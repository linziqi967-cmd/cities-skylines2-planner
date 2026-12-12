using CS2MCP;
using System.Text.Json;
var passed = new List<string>();
UIContextSnapshot Context() => new() { ViewId="game-view",GameMode="Game",LoadGeneration=4,CityEntity="10:1",ActiveTool="NetTool",ActivePrefab="Road A",Selection="0:0",SelectedRoute="0:0",IsForeground=true };
void Check(string name, Action action) { action(); passed.Add(name); }
void Equal(string a,string b) { if(a!=b) throw new Exception($"Expected {b ?? "allowed"}; got {a}"); }
string Gate(UIContextSnapshot observed,UIContextSnapshot current,long now=100,long deadline=200)=>UIContextPolicy.Rejection(observed,current,now,deadline);
Check("unchanged context allows action",()=>Equal(Gate(Context(),Context()),null));
Check("loading blocks action",()=>{var c=Context();c.IsLoading=true;Equal(Gate(Context(),c),"GAME_LOADING");});
Check("background game blocks action",()=>{var c=Context();c.IsForeground=false;Equal(Gate(Context(),c),"WINDOW_NOT_FOREGROUND");});
Check("missing observed context blocks action",()=>Equal(Gate(null,Context()),"UI_OBSERVATION_REQUIRED"));
Check("missing current UI blocks action",()=>Equal(Gate(Context(),null),"UI_NOT_READY"));
Check("expired dispatch cannot act",()=>Equal(Gate(Context(),Context(),201),"UI_REQUEST_EXPIRED"));
Check("tool changes invalidate observation",()=>{var c=Context();c.ActiveTool="BulldozeTool";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("prefab changes invalidate observation",()=>{var c=Context();c.ActivePrefab="Road B";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("selected object changes invalidate observation",()=>{var c=Context();c.Selection="101:8";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("selected route changes invalidate observation",()=>{var c=Context();c.SelectedRoute="202:9";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("reloading same city entity invalidates observation",()=>{var c=Context();c.LoadGeneration++;Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("new UI view invalidates observation",()=>{var c=Context();c.ViewId="other-view";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("menu transition invalidates observation",()=>{var c=Context();c.GameMode="MainMenu";Equal(Gate(Context(),c),"UI_CONTEXT_CHANGED");});
Check("background observation can be used after explicit foregrounding with same context",()=>{var o=Context();o.IsForeground=false;Equal(Gate(o,Context()),null);});
Check("context key cannot collide through delimiter-containing names",()=>{var a=Context();a.ActiveTool="x|y";a.ActivePrefab="z";var b=Context();b.ActiveTool="x";b.ActivePrefab="y|z";if(a.StableKey==b.StableKey)throw new Exception("collision");});
Console.WriteLine(JsonSerializer.Serialize(new { passed=passed.Count,tests=passed,scope="pure policy checks; native game/window behavior not tested" }));
