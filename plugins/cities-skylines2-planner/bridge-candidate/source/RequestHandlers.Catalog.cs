using System;
using System.Linq;
using System.Collections.Generic;
using Game.Prefabs;
using Unity.Collections;
using Unity.Entities;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        private EntityQuery m_DecorationPrefabQuery;
        private bool m_DecorationPrefabQueryCreated;
        private EntityQuery DecorationPrefabQuery
        {
            get {
                if (!m_DecorationPrefabQueryCreated) {
                    m_DecorationPrefabQuery = EntityManager.CreateEntityQuery(
                        ComponentType.ReadOnly<PrefabData>(), ComponentType.ReadOnly<PlaceableObjectData>());
                    m_DecorationPrefabQueryCreated = true;
                }
                return m_DecorationPrefabQuery;
            }
        }
        private BridgeResponse AssetCatalog(BridgeRequest request)
        {
            if (!TryGetCity(out _, out BridgeResponse error)) return error;
            string category = request.Query.TryGetValue("category", out var c) ? c : "all";
            if (!new[] { "all", "building", "road", "net", "tree", "decoration" }.Contains(category))
                return BridgeResponse.Error(400, "unknown asset category");
            request.Query.TryGetValue("query", out var search);
            int offset = request.TryGetInt("offset", out var o) ? Math.Max(0, o) : 0;
            int limit = request.TryGetInt("limit", out var l) ? Math.Max(1, Math.Min(500, l)) : 100;
            var rows = new List<(string id, string name, string kind, string type, bool locked)>();
            var ps = World.GetOrCreateSystemManaged<PrefabSystem>();
            using (var q = EntityManager.CreateEntityQuery(ComponentType.ReadOnly<PrefabData>()))
            using (var entities = q.ToEntityArray(Allocator.Temp))
            foreach (var e in entities)
            {
                string kind = EntityManager.HasComponent<BuildingData>(e) ? "building" :
                    EntityManager.HasComponent<RoadData>(e) ? "road" :
                    EntityManager.HasComponent<NetGeometryData>(e) ? "net" :
                    EntityManager.HasComponent<TreeData>(e) ? "tree" :
                    EntityManager.HasComponent<PlaceableObjectData>(e) ? "decoration" : null;
                if (kind == null || (category != "all" && category != kind)) continue;
                var p = ps.GetPrefab<PrefabBase>(e);
                if (p == null || (!string.IsNullOrEmpty(search) && p.name.IndexOf(search, StringComparison.OrdinalIgnoreCase) < 0)) continue;
                rows.Add((p.GetType().Name + ":" + p.name, p.name, kind, p.GetType().Name, IsLocked(e)));
            }
            var ordered = rows.OrderBy(x => x.id, StringComparer.Ordinal).ToList();
            var duplicateIds = new HashSet<string>(ordered.GroupBy(x => x.id).Where(g => g.Count() > 1).Select(g => g.Key));
            return BridgeResponse.Json(new {
                category, offset, limit, total = rows.Count,
                nextOffset = offset + limit < rows.Count ? (int?)(offset + limit) : null,
                identityScope = "prefab type:name; stable within this installed content set, not a globally unique package ID",
                duplicateIds = duplicateIds.ToArray(),
                stalenessWarning = LockStalenessWarning,
                assets = ordered.Skip(offset).Take(limit).Select(x => new {
                    id = x.id, name = x.name, category = x.kind, type = x.type, locked = x.locked, ambiguousIdentity = duplicateIds.Contains(x.id),
                    source = "unknown", detailRoute = "/prefabs/info?name=" + Uri.EscapeDataString(x.name)
                }).ToArray()
            });
        }

        private BridgeResponse RuntimeAssemblies()
        {
            return BridgeResponse.Json(new {
                evidence = "AppDomain loaded assemblies; assembly presence does not prove a mod is enabled or functioning",
                assemblies = AppDomain.CurrentDomain.GetAssemblies().Select(a => new {
                    name = a.GetName().Name, version = a.GetName().Version.ToString(),
                    evidence = "loaded_assembly"
                }).OrderBy(a => a.name).ToArray()
            });
        }
    }
}
