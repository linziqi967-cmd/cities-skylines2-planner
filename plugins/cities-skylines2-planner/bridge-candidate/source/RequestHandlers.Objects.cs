using System;
using System.Collections.Generic;
using Game.Prefabs;
using Unity.Collections;
using Unity.Entities;
using Unity.Mathematics;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        private BridgeResponse ObjectsNear(BridgeRequest request)
        {
            if (!TryGetCity(out _, out var error)) return error;
            if (!request.TryGetFloat("x", out var x) || !request.TryGetFloat("z", out var z)) return BridgeResponse.Error(400,"x and z required");
            float radius=request.TryGetFloat("radius",out var r)?math.clamp(r,1,500):100;
            int offset=request.TryGetInt("offset",out var o)?Math.Max(o,0):0;
            int limit=request.TryGetInt("limit",out var l)?math.clamp(l,1,200):50;
            request.Query.TryGetValue("query",out var search);
            var ps=World.GetOrCreateSystemManaged<PrefabSystem>();
            var rows=new List<object>(); int total=0;
            using(var q=EntityManager.CreateEntityQuery(new EntityQueryDesc{
                All=new[]{ComponentType.ReadOnly<Game.Objects.Static>(),ComponentType.ReadOnly<Game.Objects.Transform>(),ComponentType.ReadOnly<PrefabRef>()},
                None=new[]{ComponentType.ReadOnly<Game.Tools.Temp>(),ComponentType.ReadOnly<Game.Common.Deleted>(),ComponentType.ReadOnly<Game.Common.Owner>()}
            }))
            using(var entities=q.ToEntityArray(Allocator.Temp)) foreach(var e in entities){
                var pos=EntityManager.GetComponentData<Game.Objects.Transform>(e).m_Position;
                if(math.distance(pos.xz,new float2(x,z))>radius)continue;
                var p=ps.GetPrefab<PrefabBase>(EntityManager.GetComponentData<PrefabRef>(e).m_Prefab);
                if(p==null || (!string.IsNullOrEmpty(search)&&p.name.IndexOf(search,StringComparison.OrdinalIgnoreCase)<0))continue;
                if(total++<offset || rows.Count>=limit)continue;
                rows.Add(new{entity=new{index=e.Index,version=e.Version},prefab=p.name,position=new{x=pos.x,y=pos.y,z=pos.z},
                    kind=EntityManager.HasComponent<Game.Objects.Tree>(e)?"tree":EntityManager.HasComponent<Game.Buildings.Building>(e)?"building":"prop"});
            }
            return BridgeResponse.Json(new{total,offset,nextOffset=offset+limit<total?(int?)(offset+limit):null,objects=rows,note="Standalone static objects only; entity IDs are session-specific. Includes props absent from the old trees-only listing."});
        }
    }
}
