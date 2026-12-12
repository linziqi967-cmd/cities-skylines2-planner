using System;
using System.Diagnostics;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using Game.Simulation;
using Game.SceneFlow;
using Game.Tools;
using Game.UI.InGame;
using Unity.Entities;
using cohtml.Net;

namespace CS2MCP
{
    public sealed partial class RequestHandlers
    {
        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);

        private UIContextSnapshot ReadUIContext(View view)
        {
            var manager = GameManager.instance;
            if (manager == null || view == null) return null;
            int ownPid = Process.GetCurrentProcess().Id;
            int frontPid = 0;
            try {
                uint pid;
                GetWindowThreadProcessId(GetForegroundWindow(), out pid);
                frontPid = checked((int)pid);
            } catch (DllNotFoundException) { }
              catch (EntryPointNotFoundException) { }

            var tools = World.GetExistingSystemManaged<ToolSystem>();
            var selected = World.GetExistingSystemManaged<SelectedInfoUISystem>();
            var city = World.GetExistingSystemManaged<CitySystem>();
            return new UIContextSnapshot {
                ViewId = RuntimeHelpers.GetHashCode(view).ToString(),
                GameMode = manager.gameMode.ToString(),
                LoadGeneration = m_System.UILoadGeneration,
                CityEntity = EntityText(city != null ? city.City : Entity.Null),
                ActiveTool = tools?.activeTool?.GetType().FullName,
                ActivePrefab = tools?.activePrefab?.name,
                Selection = EntityText(selected != null ? selected.selectedEntity : Entity.Null),
                SelectedRoute = EntityText(selected != null ? selected.selectedRoute : Entity.Null),
                IsLoading = manager.isGameLoading,
                IsForeground = ownPid == frontPid && UnityEngine.Application.isFocused,
                GameProcessId = ownPid,
                ForegroundProcessId = frontPid,
                CapturedAtMilliseconds = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
            };
        }

        private static string EntityText(Entity entity) => entity.Index + ":" + entity.Version;
    }
}
