using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Game.SceneFlow;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using cohtml.Net;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        private sealed class UIJob
        {
            public BridgeRequest Request;
            public UIContextSnapshot ObservedContext;
            public long Deadline;
            public bool IsMutation;
            public UIOperation Operation;
            public bool ExpiryNotified;
        }
        private sealed class UIOperation
        {
            public string requestId;
            public string fingerprint;
            public string status;
            public string startedAt;
            public string finishedAt;
            public UIContextSnapshot contextBefore;
            public bool nativeDispatchAttempted;
            public JToken response;
            public string error;
            public string deadlineWarning;
            public string verification = "unverified; dispatch is not proof of a completed city change";
        }
        private View m_UIBridgeView;
        private readonly Dictionary<string, UIJob> m_UIJobs = new Dictionary<string, UIJob>();
        private readonly Dictionary<string, UIOperation> m_UIOperations = new Dictionary<string, UIOperation>();
        private readonly ConcurrentQueue<KeyValuePair<string, string>> m_UICallbacks = new ConcurrentQueue<KeyValuePair<string, string>>();
        private int m_UIMainThreadId;
        private string m_UIObservationToken;
        private UIContextSnapshot m_UIObservedContext;
        private long m_UIObservationDeadline;
        private static long UINow => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        internal void TickUIRequests()
        {
            m_UIMainThreadId = Thread.CurrentThread.ManagedThreadId;
            while (m_UICallbacks.TryDequeue(out var callback)) CompleteUIRequest(callback.Key, callback.Value);
            long now = UINow;
            foreach (var id in m_UIJobs.Where(p => now > p.Value.Deadline).Select(p => p.Key).ToArray()) {
                var job = m_UIJobs[id];
                if (!job.ExpiryNotified && job.Operation != null) {
                    job.Operation.status = "unknown_outcome";
                    job.Operation.error = "UI callback deadline expired; query /ui/operation and reobserve before deciding what happened";
                    job.Operation.deadlineWarning = job.Operation.error;
                    job.Operation.finishedAt = DateTime.UtcNow.ToString("O");
                }
                if (!job.ExpiryNotified) job.Request.Complete(BridgeResponse.Json(new {
                    error = "UI callback deadline expired; outcome unknown. Do not replay under a new requestId.",
                    requestId = job.Operation?.requestId, status = "unknown_outcome"
                }, 504));
                job.ExpiryNotified = true;
                // Keep the job briefly so a late native callback can still update its operation receipt.
                if (now > job.Deadline + 60000) m_UIJobs.Remove(id);
            }
        }

        private BridgeResponse UIOperationResult(BridgeRequest request)
        {
            request.Query.TryGetValue("requestId", out var id);
            if (id == null || !Regex.IsMatch(id, "^[a-zA-Z0-9_-]{8,100}$"))
                return BridgeResponse.Error(400, "provide a valid requestId");
            if (!m_UIOperations.TryGetValue(id, out var operation))
                return BridgeResponse.Json(new { requestId = id, status = "unavailable", outcome = "unknown", error = "No in-process receipt available; this does not prove the request was never dispatched" }, 404);
            return BridgeResponse.Json(new { operation, replayed = false, receiptLifetime = "current game process; durable caller journal must survive restarts" });
        }

        private BridgeResponse HandleUICommand(BridgeRequest request, bool trigger)
        {
            request.Query.TryGetValue("requestId", out var externalId);
            externalId = externalId ?? Guid.NewGuid().ToString("N");
            if (!Regex.IsMatch(externalId, "^[a-zA-Z0-9_-]{8,100}$")) return BridgeResponse.Error(400, "Invalid UI requestId");
            string fingerprint;
            using (var hash = SHA256.Create()) {
                var ordered = request.Query.Where(p => p.Key != "requestId" && p.Key != "uiTriggerPath" && p.Key != "uiTriggerArguments").OrderBy(p => p.Key, StringComparer.Ordinal).ToArray();
                fingerprint = BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(new { request.Path, ordered })))).Replace("-", "");
            }
            if (m_UIOperations.TryGetValue(externalId, out var prior))
                return prior.fingerprint == fingerprint
                    ? BridgeResponse.Json(new { operation = prior, dispatched = false, replayed = false, fromReceipt = true })
                    : BridgeResponse.Error(409, "requestId already belongs to a different UI request; nothing dispatched");
            if (m_UIOperations.Count >= 256) {
                var oldest = m_UIOperations.Where(p => p.Value.status != "pending").OrderBy(p => p.Value.startedAt, StringComparer.Ordinal).FirstOrDefault();
                if (oldest.Key == null) return BridgeResponse.Error(503, "UI operation receipt capacity reached");
                m_UIOperations.Remove(oldest.Key);
            }
            var operation = new UIOperation { requestId = externalId, fingerprint = fingerprint, status = "pending", startedAt = DateTime.UtcNow.ToString("O") };
            m_UIOperations.Add(externalId, operation);
            request.Query["requestId"] = externalId;
            BridgeResponse response;
            try {
                response = UINow > request.ReceivedAtMilliseconds + 7000
                    ? BridgeResponse.Error(409, "UI_REQUEST_EXPIRED: queued request exceeded its dispatch deadline; nothing dispatched")
                    : trigger ? UITrigger(request) : UIRequest(request);
            } catch (Exception error) {
                response = BridgeResponse.Error(500, "UI request failed: " + error.Message);
            }
            if (response != null && operation.status == "pending") {
                operation.status = operation.nativeDispatchAttempted ? "unknown_outcome" : "rejected";
                operation.finishedAt = DateTime.UtcNow.ToString("O");
                try { operation.response = JToken.Parse(Encoding.UTF8.GetString(response.Body)); operation.error = operation.response["error"]?.ToString(); }
                catch { operation.error = "Unable to decode native response"; }
            }
            return response;
        }

        private BridgeResponse UIRequest(BridgeRequest request)
        {
            TickUIRequests();
            var manager = GameManager.instance;
            var view = manager?.userInterface?.view?.View;
            if (view == null || !view.IsReadyForBindings()) return BridgeResponse.Error(503, "Game UI is not ready");
            if (m_UIJobs.Values.Any(j => UINow <= j.Deadline))
                return BridgeResponse.Error(409, "UI_BUSY: another UI request is pending; await its result before observing or acting");
            if (m_UIJobs.Count >= 16) return BridgeResponse.Error(503, "Too many pending UI callbacks; reobserve later");
            if (!ReferenceEquals(view, m_UIBridgeView)) {
                m_UIObservationToken = null;
                m_UIObservedContext = null;
                view.BindCall("CS2MCP_UI_Result", (Action<string, string>)CompleteUIRequest);
                view.BindCall("CS2MCP_UI_CheckContext", (Func<string, string>)CheckUIRequestContext);
                m_UIBridgeView = view;
            }
            string body;
            try { body = ReadUIScript(); }
            catch (Exception error) { return BridgeResponse.Error(503, "UI script unavailable; no mutation dispatched: " + error.Message); }
            if (!body.Contains("CS2MCP_UI_PROTOCOL=2")) return BridgeResponse.Error(409, "UI script protocol mismatch; deploy protocol 2 script before actions");
            bool mutation = request.Path != "/ui/snapshot";
            long now = UINow;
            long deadline = Math.Min(now + 7000, request.ReceivedAtMilliseconds + 7000);
            if (now > deadline) return BridgeResponse.Error(409, "UI_REQUEST_EXPIRED: queued request is too old");
            var current = ReadUIContext(view);
            UIOperation operation = null;
            if (mutation) {
                if (!request.Query.TryGetValue("requestId", out var externalId) || !m_UIOperations.TryGetValue(externalId, out operation))
                    return BridgeResponse.Error(409, "UI operation must pass through native receipt coordinator");
                request.Query.TryGetValue("token", out var token);
                if (token == null || token != m_UIObservationToken || now > m_UIObservationDeadline)
                    return BridgeResponse.Error(409, "UI_OBSERVATION_REQUIRED: take a fresh snapshot before this action/trigger");
                string rejection = UIContextPolicy.Rejection(m_UIObservedContext, current, now, m_UIObservationDeadline);
                if (rejection != null) return BridgeResponse.Json(new { error = rejection, dispatched = false, nativeContext = current }, 409);
                operation.contextBefore = m_UIObservedContext;
            }
            string id = Guid.NewGuid().ToString("N");
            var job = new UIJob { Request = request, ObservedContext = mutation ? m_UIObservedContext : current, Deadline = deadline, IsMutation = mutation, Operation = operation };
            m_UIJobs.Add(id, job);
            if (mutation) { m_UIObservationToken = null; m_UIObservedContext = null; }
            var args = new Dictionary<string, string>(request.Query);
            args["operation"] = mutation ? (request.Path == "/ui/trigger" ? "trigger" : "action") : "snapshot";
            args["deadlineMilliseconds"] = job.Deadline.ToString(System.Globalization.CultureInfo.InvariantCulture);
            using (var sha = SHA256.Create()) args["scriptHash"] = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(body))).Replace("-", "").ToLowerInvariant();
            string script = "(function(){var requestId=" + JsonConvert.SerializeObject(id) + ",args=" + JsonConvert.SerializeObject(args) + ";" + body + "})();";
            try { if (operation != null) operation.nativeDispatchAttempted = true; view.ExecuteScript(script); }
            catch (Exception error) {
                m_UIJobs.Remove(id);
                if (operation != null) { operation.status = "unknown_outcome"; operation.error = error.Message; operation.finishedAt = DateTime.UtcNow.ToString("O"); }
                return BridgeResponse.Json(new { error = "UI script dispatch failed; outcome unknown: " + error.Message, requestId = operation?.requestId }, 500);
            }
            return null;
        }

        private string CheckUIRequestContext(string id)
        {
            if (Thread.CurrentThread.ManagedThreadId != m_UIMainThreadId)
                return JsonConvert.SerializeObject(new { allowed = false, error = "UI_CONTEXT_THREAD_UNAVAILABLE: native context must be checked on the game main thread" });
            if (!m_UIJobs.TryGetValue(id, out var job) || !job.IsMutation)
                return JsonConvert.SerializeObject(new { allowed = false, error = "UI_REQUEST_UNAVAILABLE" });
            var view = GameManager.instance?.userInterface?.view?.View;
            var current = ReadUIContext(view);
            string rejection = UIContextPolicy.Rejection(job.ObservedContext, current, UINow, job.Deadline);
            return JsonConvert.SerializeObject(new { allowed = rejection == null, error = rejection, nativeContext = current });
        }

        private void CompleteUIRequest(string id, string payload)
        {
            if (Thread.CurrentThread.ManagedThreadId != m_UIMainThreadId) { m_UICallbacks.Enqueue(new KeyValuePair<string, string>(id, payload)); return; }
            if (!m_UIJobs.TryGetValue(id, out var job)) return;
            m_UIJobs.Remove(id);
            try {
                var result = JObject.Parse(payload);
                result["nativeContext"] = job.ObservedContext != null ? JObject.FromObject(job.ObservedContext) : null;
                if (job.Operation != null) {
                    job.Operation.status = result.Value<bool?>("dispatched") == true ? "dispatch_reported" : result.Value<bool?>("dispatchAttempted") == true ? "unknown_outcome" : result["error"] != null ? "rejected" : "callback_received";
                    job.Operation.response = result.DeepClone();
                    job.Operation.error = result.Value<string>("error");
                    job.Operation.finishedAt = DateTime.UtcNow.ToString("O");
                    result["requestId"] = job.Operation.requestId;
                    result["operationStatus"] = job.Operation.status;
                } else if (result.Value<string>("token") == id && result["error"] == null) {
                    var current = ReadUIContext(GameManager.instance?.userInterface?.view?.View);
                    bool unchanged = current != null && current.StableKey == job.ObservedContext?.StableKey && UINow <= job.Deadline;
                    result["observationUsable"] = unchanged;
                    if (unchanged) { m_UIObservationToken = id; m_UIObservedContext = current; m_UIObservationDeadline = UINow + 60000; }
                }
                job.Request.Complete(BridgeResponse.Json(result));
            } catch (Exception error) {
                if (job.Operation != null) { job.Operation.status = "unknown_outcome"; job.Operation.error = error.Message; job.Operation.finishedAt = DateTime.UtcNow.ToString("O"); }
                job.Request.Complete(BridgeResponse.Error(500, "Invalid UI callback; outcome unknown: " + error.Message));
            }
        }

        private static string ReadUIScript()
        {
            string external = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) + "Low", "Colossal Order", "Cities Skylines II", "Mods", "CS2MCP", "UIBridge.js");
            if (File.Exists(external)) return File.ReadAllText(external, Encoding.UTF8);
            using (var stream = typeof(RequestHandlers).Assembly.GetManifestResourceStream("CS2MCP.UIBridge.js")) {
                if (stream == null) throw new InvalidOperationException("Embedded UI bridge script missing");
                using (var reader = new StreamReader(stream, Encoding.UTF8)) return reader.ReadToEnd();
            }
        }
    }
}
