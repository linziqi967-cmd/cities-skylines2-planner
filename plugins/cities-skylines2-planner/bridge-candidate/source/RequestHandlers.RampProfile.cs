using Colossal.Mathematics;
using Game.Common;
using Game.Net;
using Game.Prefabs;
using Game.Simulation;
using Game.Tools;
using Unity.Entities;
using Unity.Mathematics;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        private string ProfilePrefab(Entity entity)
        {
            var prefabs = World.GetExistingSystemManaged<PrefabSystem>();
            return EntityManager.HasComponent<PrefabRef>(entity) &&
                prefabs.TryGetPrefab<PrefabBase>(EntityManager.GetComponentData<PrefabRef>(entity).m_Prefab, out var asset)
                ? asset.name : null;
        }

        private bool PermanentRoad(Entity e) => EntityManager.Exists(e) &&
            EntityManager.HasComponent<Road>(e) && EntityManager.HasComponent<Edge>(e) &&
            EntityManager.HasComponent<Curve>(e) && !EntityManager.HasComponent<Temp>(e) &&
            !EntityManager.HasComponent<Deleted>(e);

        private BridgeResponse FairRamp(BridgeRequest request)
        {
            if (!TryGetCity(out _, out var error)) return error;
            if (World.GetExistingSystemManaged<SimulationSystem>().selectedSpeed != 0)
                return BridgeResponse.Error(409, "Pause the city before editing a ramp.");
            if (!request.TryGetInt("index", out int index) || !request.TryGetInt("version", out int version))
                return BridgeResponse.Error(400, "Missing permanent ramp reference.");
            var entity = new Entity { Index = index, Version = version };
            if (!PermanentRoad(entity) || ProfilePrefab(entity) != "Highway Oneway - 1 lane")
                return BridgeResponse.Error(409, "Only an existing one-lane highway ramp can be edited.");
            var edge = EntityManager.GetComponentData<Edge>(entity);
            var oldEnd = edge.m_End;
            var original = EntityManager.GetComponentData<Curve>(entity);
            var curve = original.m_Bezier;
            if (!request.TryGetFloat("startX", out float expectedX) || !request.TryGetFloat("startZ", out float expectedZ)
                || !math.all(math.isfinite(new float2(expectedX,expectedZ)))
                || math.distance(curve.a.xz, new float2(expectedX,expectedZ)) > 0.5f)
                return BridgeResponse.Error(409, "Ramp start does not match the survey.");
            bool merge = request.Query.ContainsKey("target");
            if (merge)
            {
                if (!request.TryGetInt("target",out int target) || !request.TryGetInt("targetVersion",out int targetVersion))
                    return BridgeResponse.Error(400,"Both target node references are required.");
                var node = new Entity { Index=target, Version=targetVersion };
                if (!EntityManager.Exists(node) || !EntityManager.HasComponent<Node>(node) ||
                    !EntityManager.HasBuffer<ConnectedEdge>(node) || !EntityManager.HasBuffer<ConnectedEdge>(oldEnd) ||
                    node == edge.m_Start || node == oldEnd || EntityManager.HasComponent<Deleted>(node))
                    return BridgeResponse.Error(409,"Target node is unavailable.");
                var former = EntityManager.GetBuffer<ConnectedEdge>(oldEnd,true);
                if (former.Length != 1 || former[0].m_Edge != entity)
                    return BridgeResponse.Error(409,"Only an isolated ramp tip can be joined.");
                var links = EntityManager.GetBuffer<ConnectedEdge>(node,true);
                if (links.Length != 2) return BridgeResponse.Error(409,"Expected an uninterrupted mainline node.");
                bool incoming=false, outgoing=false;
                for(int j=0;j<links.Length;j++)
                {
                    var link=links[j].m_Edge;
                    if (!PermanentRoad(link) || ProfilePrefab(link)!="Highway Oneway - 3 lanes")
                        return BridgeResponse.Error(409,"Merge target must be a three-lane mainline.");
                    var host=EntityManager.GetComponentData<Edge>(link);
                    incoming |= host.m_End==node;
                    outgoing |= host.m_Start==node;
                }
                if (!incoming || !outgoing) return BridgeResponse.Error(409,"Target carriageway has inconsistent direction.");
                var end=EntityManager.GetComponentData<Node>(node).m_Position;
                if(math.distance(end.xz,curve.d.xz)>100f || math.distance(end.xz,curve.a.xz)>170f)
                    return BridgeResponse.Error(409,"Merge must remain local.");
                if(!request.TryGetFloat("bx",out float bx) || !request.TryGetFloat("bz",out float bz) ||
                    !request.TryGetFloat("cx",out float cx) || !request.TryGetFloat("cz",out float cz) ||
                    !math.all(math.isfinite(new float4(bx,bz,cx,cz))))
                    return BridgeResponse.Error(400,"Supply surveyed horizontal controls.");
                curve.d=end;
                curve.b.xz=new float2(bx,bz);
                curve.c.xz=new float2(cx,cz);
                edge.m_End=node;
            }
            float span=math.distance(curve.a.xz,curve.d.xz);
            if (span<2) return BridgeResponse.Error(409,"Ramp has no measurable span.");
            var chord=(curve.d.xz-curve.a.xz)/span;
            float t1=math.dot(curve.b.xz-curve.a.xz,chord)/span;
            float t2=math.dot(curve.c.xz-curve.a.xz,chord)/span;
            if (t1<0 || t2<t1 || t2>1) return BridgeResponse.Error(409,"Curve backtracks within the segment.");
            curve.b.y=math.lerp(curve.a.y,curve.d.y,t1);
            curve.c.y=math.lerp(curve.a.y,curve.d.y,t2);
            float grade=100f*math.abs(curve.d.y-curve.a.y)/span;
            if (grade>6.2f) return BridgeResponse.Error(409,"Endpoint grade exceeds 6.2 percent.");
            bool apply=request.TryGetBool("apply",out bool value) && value;
            if (apply)
            {
                if (merge)
                {
                    EntityManager.GetBuffer<ConnectedEdge>(oldEnd).RemoveAt(0);
                    EntityManager.GetBuffer<ConnectedEdge>(edge.m_End).Add(new ConnectedEdge { m_Edge=entity });
                    EntityManager.SetComponentData(entity,edge);
                    EntityManager.AddComponent<Updated>(oldEnd);
                }
                var revised=original;
                revised.m_Bezier=curve;
                revised.m_Length=MathUtils.Length(curve);
                EntityManager.SetComponentData(entity,revised);
                EntityManager.AddComponent<Updated>(entity);
                EntityManager.AddComponent<Updated>(edge.m_Start);
                EntityManager.AddComponent<Updated>(edge.m_End);
            }
            return BridgeResponse.Json(new { applied=apply, merge, gradeUpperBound=grade,
                edge=index, start=edge.m_Start.Index, end=edge.m_End.Index,
                controlBHeight=curve.b.y,controlCHeight=curve.c.y });
        }
    }
}
