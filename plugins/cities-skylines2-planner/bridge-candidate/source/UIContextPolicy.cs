using System;
using System.Globalization;
using System.Linq;

namespace CS2MCP
{
    // Independent of Unity so invalid-context cases can be exercised without starting the game.
    public sealed class UIContextSnapshot
    {
        public string ViewId;
        public string GameMode;
        public int LoadGeneration;
        public string CityEntity;
        public string ActiveTool;
        public string ActivePrefab;
        public string Selection;
        public string SelectedRoute;
        public bool IsLoading;
        public bool IsForeground;
        public int GameProcessId;
        public int ForegroundProcessId;
        public long CapturedAtMilliseconds;

        public string StableKey => string.Concat(new[] {
            ViewId, GameMode, LoadGeneration.ToString(CultureInfo.InvariantCulture),
            CityEntity, ActiveTool, ActivePrefab, Selection, SelectedRoute
        }.Select(value => { var s = value ?? ""; return s.Length + ":" + s; }));
    }

    public static class UIContextPolicy
    {
        public static string Rejection(UIContextSnapshot observed, UIContextSnapshot current,
            long nowMilliseconds, long deadlineMilliseconds)
        {
            if (nowMilliseconds > deadlineMilliseconds) return "UI_REQUEST_EXPIRED";
            if (current == null) return "UI_NOT_READY";
            if (current.IsLoading) return "GAME_LOADING";
            if (!current.IsForeground) return "WINDOW_NOT_FOREGROUND";
            if (observed == null) return "UI_OBSERVATION_REQUIRED";
            if (!string.Equals(observed.StableKey, current.StableKey, StringComparison.Ordinal))
                return "UI_CONTEXT_CHANGED";
            return null;
        }
    }
}
