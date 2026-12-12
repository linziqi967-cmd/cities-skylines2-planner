import importlib.util,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('audit_rail_curves.py'));audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
def edge(ys=(0,1,2,3)):
    return {'track_edge_id':'fixture:1:1','curve':{k:{'x':i*100,'y':ys[i],'z':0} for i,k in enumerate('abcd')}}
class AuditTests(unittest.TestCase):
    def test_regular_grade(self):self.assertTrue(audit.analyse([edge()],2,100)['geometryPass'])
    def test_endpoint_chord_hides_steep_tangent(self):
        result=audit.analyse([edge((0,30,-30,0))],6,100);self.assertFalse(result['geometryPass']);self.assertEqual(result['tracks'][0]['endpointChordGradePct'],0)
    def test_cusp_fails(self):
        e=edge();e['curve']['b']=dict(e['curve']['a']);self.assertFalse(audit.analyse([e],6,100)['geometryPass'])
    def test_bad_or_duplicate_input(self):
        for es in [[],[edge(),edge()]]:
            with self.assertRaises(ValueError):audit.analyse(es,6,100)
        e=edge();e['curve']['b']['y']=float('nan')
        with self.assertRaises(ValueError):audit.analyse([e],6,100)
    def test_native_regression_curves(self):
        fixture=Path(__file__).with_name('rail-audit-regression.json')
        records=json.loads(fixture.read_text(encoding='utf-8'))
        report=audit.analyse(records,6,100)
        self.assertEqual(sum(not r['geometryPass'] for r in report['tracks']),3)
        self.assertFalse(report['vehicleRunVerified'])
        for r in report['tracks']:self.assertGreater(r['sampledMaxGradePct'],16)
if __name__=='__main__':unittest.main()
