import unittest,tempfile,shutil,json
from pathlib import Path
from agent import investigate
from run import report

class Tests(unittest.TestCase):
    def case(self,n):
        return investigate(Path('bundles')/str(n))
    def test_outcomes(self):
        for n,domain in enumerate(['contract','dependency',None,None,'access','dependency','contract',None,None,'contract'],101):
            r=self.case(n)
            self.assertEqual((r['diagnosis'] or {}).get('domain'),domain)
            self.assertEqual(r['status'],{104:'false alarm',109:'recovered'}.get(n,'active'))
            self.assertFalse(r['approval']['executed'])
            self.assertEqual(bool(r['approval']['recommendation']),n in [101,102,105,106,107])
            for ref in r['approval']['justification']+[x['ref'] for x in r['chain']]:
                self.assertIn(ref,r['evidence'])
    def test_noise(self):
        r=self.case(106)
        self.assertTrue(r['flags'])
        for secret in ('fakeSecret999','person@example.org'): self.assertNotIn(secret,report(r)+json.dumps(r))
    def test_late(self):
        self.assertNotIn('changes:1',self.case(110)['diagnosis']['refs'])
    def test_readonly(self):
        def snapshot():return {p:p.read_bytes() for p in Path('bundles').rglob('*.json')}
        before=snapshot()
        self.case(101)
        self.assertEqual(before,snapshot())
    def test_mutations(self):
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)/'input'
            shutil.copytree('bundles/101',d)
            f=d/'logs.json'
            rows=json.loads(f.read_text());rows[0]['required']='<script>alert(1)</script>'
            f.write_text(json.dumps(rows))
            self.assertNotIn(rows[0]['required'],report(investigate(d)))
            f.unlink();f.symlink_to(Path('bundles/101/logs.json').resolve())
            self.assertIsNone(investigate(d)['diagnosis'])
            (d/'metrics.json').unlink()
            self.assertEqual(investigate(d)['status'],'unknown')
    def test_disconnected(self):
        self.assertEqual([e['entity'] for e in self.case(107)['chain']],['clean','gold','dispatch'])
