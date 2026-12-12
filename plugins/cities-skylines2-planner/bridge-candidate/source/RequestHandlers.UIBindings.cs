using System;
using System.Collections.Generic;
using System.Linq;
using System.Globalization;
using Colossal.UI.Binding;
using Game.SceneFlow;
using Newtonsoft.Json.Linq;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        private IEnumerable<BindingBase> LiveUIBindings()
        {
            IEnumerable<BindingBase> Walk(IBinding binding) {
                if (binding is BindingBase leaf) yield return leaf;
                if (binding is IBindingGroup group)
                    foreach (var child in group.bindings)
                        foreach (var item in Walk(child)) yield return item;
            }
            return Walk((IBinding)GameManager.instance.userInterface.bindings);
        }
        private BridgeResponse UIBindings(BridgeRequest request)
        {
            if (GameManager.instance?.userInterface?.bindings == null) return BridgeResponse.Error(503, "Game UI bindings are not ready");
            request.Query.TryGetValue("group", out string group);
            var rows = LiveUIBindings().Where(b => string.IsNullOrEmpty(group) || b.group == group).Select(b => {
                object value = null;
                var prop = b.GetType().GetProperty("value");
                if (prop != null && (prop.PropertyType.IsPrimitive || prop.PropertyType == typeof(string))) {
                    try { value = prop.GetValue(b); if (value is string text && text.Length > 12000) value = text.Substring(0, 12000); } catch { }
                }
                return new { group = b.group, name = b.name, path = b.path, type = b.debugType.ToString(), attached = b.attached,
                    argumentTypes = b.GetType().GenericTypeArguments.Select(t => t.FullName).ToArray(), value,
                    implementation = b.GetType().FullName, assembly = b.GetType().Assembly.GetName().Name };
            }).ToArray();
            return BridgeResponse.Json(new { total = rows.Length, bindings = rows, note = "Live registered bindings; existence is not functional verification. Only primitive values are exposed." });
        }
        private BridgeResponse UITrigger(BridgeRequest request)
        {
            if (GameManager.instance?.userInterface?.bindings == null) return BridgeResponse.Error(503, "Game UI bindings are not ready");
            if (GameManager.instance.isGameLoading) return BridgeResponse.Error(409, "Wait for loading to complete");
            request.Query.TryGetValue("group", out var group); request.Query.TryGetValue("name", out var name);
            var matches = LiveUIBindings().Where(b => b.group == group && b.name == name && b.attached && b.debugType.ToString() == "Trigger").ToArray();
            if (matches.Length != 1) return BridgeResponse.Error(400, "Expected exactly one attached trigger from /ui/bindings");
            var types = matches[0].GetType().GenericTypeArguments;
            JArray args;
            try { args = JArray.Parse(request.Query.TryGetValue("arguments", out var raw) ? raw : "[]"); }
            catch (Newtonsoft.Json.JsonException) { return BridgeResponse.Error(400, "Trigger arguments must be a JSON array"); }
            if (args.Count != types.Length) return BridgeResponse.Error(400, "Trigger argument count mismatch");
            for (int i = 0; i < types.Length; i++) {
                var t = types[i]; var a = args[i];
                bool valid = ValidUIPrimitive(t, a);
                if (!valid) return BridgeResponse.Error(400, "Unsupported argument type or mismatched value: " + t.Name);
            }
            request.Query["uiTriggerPath"] = matches[0].path;
            request.Query["uiTriggerArguments"] = args.ToString(Newtonsoft.Json.Formatting.None);
            return UIRequest(request);
        }
        private static bool ValidUIPrimitive(Type type, JToken value)
        {
            if (type == typeof(string)) return value.Type == JTokenType.String;
            if (type == typeof(bool)) return value.Type == JTokenType.Boolean;
            if (type == typeof(int) || type == typeof(uint) || type == typeof(long)) {
                if (value.Type != JTokenType.Integer || !decimal.TryParse(value.ToString(Newtonsoft.Json.Formatting.None), NumberStyles.Integer, CultureInfo.InvariantCulture, out var n)) return false;
                return type == typeof(int) ? n >= int.MinValue && n <= int.MaxValue : type == typeof(uint) ? n >= uint.MinValue && n <= uint.MaxValue : n >= long.MinValue && n <= long.MaxValue;
            }
            if (type == typeof(float) || type == typeof(double)) {
                if ((value.Type != JTokenType.Integer && value.Type != JTokenType.Float) || !double.TryParse(value.ToString(Newtonsoft.Json.Formatting.None), NumberStyles.Float, CultureInfo.InvariantCulture, out var n)) return false;
                return !double.IsNaN(n) && !double.IsInfinity(n) && (type != typeof(float) || Math.Abs(n) <= float.MaxValue);
            }
            return false;
        }
    }
}
