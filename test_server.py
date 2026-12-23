"""Local HTTP smoke test: python test_server.py"""
import json, os, re, subprocess, sys, tempfile, time, unittest, sqlite3
import server
from http.cookiejar import CookieJar
from urllib.request import build_opener, HTTPCookieProcessor, Request, urlopen
from pathlib import Path
from socket import socket

class TestLicenza(unittest.TestCase):
    def test_workflow(self):
        with tempfile.TemporaryDirectory() as tmp:
            with socket() as sock:
                sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]
            base=f'http://127.0.0.1:{port}'
            env=dict(os.environ,LICENZA_DB=str(Path(tmp)/'test.sqlite'))
            log=Path(tmp)/'server.log'
            out=log.open('w',encoding='utf-8')
            proc=subprocess.Popen([sys.executable,'server.py','--port',str(port)],cwd=Path(__file__).parent,env=env,stdout=out,stderr=subprocess.DEVNULL)
            try:
                for _ in range(60):
                    try:
                        with urlopen(base,timeout=1) as f: self.assertIn(b'Licenza',f.read())
                        break
                    except OSError: time.sleep(.1)
                else: self.fail('Server did not start')
                with urlopen(base+'/?utm_source=chatgpt.com') as f:
                    self.assertIn('text/html', f.headers['Content-Type']); self.assertIn(b'Licenza', f.read())
                with urlopen(base+'/app.js') as f: self.assertIn(b'function send',f.read())
                def client():
                    opener=build_opener(HTTPCookieProcessor(CookieJar()))
                    def api(op,**data):
                        req=Request(base+'/api',data=json.dumps(dict(op=op,**data)).encode(),headers={'Content-Type':'application/json'})
                        with opener.open(req) as f: return json.load(f)
                    return api
                admin, employee, it=client(),client(),client()
                self.assertEqual(admin('state'),{})
                self.assertIn('error',admin('login',login='admin@gmail.com',**{'pass':'bad'}))
                a=admin('login',login='admin@gmail.com',**{'pass':'admin1234'})
                self.assertEqual(a['me']['role'],0)
                self.assertIn('error',employee('register',login='Old Name',**{'pass':'Employee-123'}))
                self.assertIn('error',employee('register',login='admin@gmail.com',**{'pass':'Employee-123'}))
                e=employee('register',login='employee@example.com',**{'pass':'Employee-123'})
                self.assertEqual(e['me']['role'],2); self.assertEqual(e['r'],[])
                e=employee('request',a=0,pc='TEST-PC',rev=e['rev']); self.assertEqual(len(e['r']),1)
                self.assertIn('error',employee('change',i=0,s=1,rev=e['rev']))
                self.assertIn('error',employee('audit'))
                self.assertIn('error',employee('license',n='Test',total=2,end='2030-01-01',rev=e['rev']))
                self.assertIn('error',admin('change',i=0,s=1,rev=a['rev']))
                a=admin('state'); initial=a['l'][0]['used']; a=admin('change',i=0,s=1,rev=a['rev']); self.assertEqual(a['r'][0]['s'],1)
                it('register',login='it@example.com',**{'pass':'IT-password-123'})
                self.assertTrue(admin('moderate',login='it@example.com',s='approve')['done'])
                i=it('login',login='it@example.com',**{'pass':'IT-password-123'}); self.assertEqual(i['me']['role'],1)
                for status in (4,5,2):
                    i=it('change',i=0,s=status,rev=i['rev']); self.assertEqual(i['r'][0]['s'],status)
                self.assertEqual(i['l'][0]['used'],initial+1)
                self.assertIn('TEST-PC',i['devices'])
                self.assertIn('error',employee('device',pc='TEST-PC',room='309',rev=i['rev']))
                latest=employee('ping')['feed'][0]
                self.assertEqual(latest['kind'],'2')
                self.assertTrue(employee('readFeed',last=latest['id'])['inbox'][0]['seen'])
                i=admin('device',pc='TEST-PC',room='309',rev=i['rev'])
                self.assertEqual(employee('state')['devices']['TEST-PC'],'309')
                i=it('comment',i=0,name='Done',rev=i['rev']); self.assertEqual(i['r'][0]['notes'][0]['text'],'Done')
                e=employee('state'); self.assertEqual(e['r'][0]['s'],2)
                a=admin('license',n='New app',total='5',end='2030-01-01',rev=i['rev']); self.assertEqual(a['l'][-1]['n'],'New app')
                self.assertTrue(admin('audit',s='users')['audit'])
                admin('moderate',login='employee@example.com',s='warn',name='Test notice'); notice=employee('ping')['notice']; self.assertEqual(notice['body'],'Test notice')
                self.assertIsNone(employee('seen',i=notice['id'])['notice'])
                admin('moderate',login='employee@example.com',s='block'); self.assertEqual(employee('state'),{})
                admin('moderate',login='employee@example.com',s='unblock'); self.assertEqual(employee('login',login='employee@example.com',**{'pass':'Employee-123'})['me']['role'],2)
                self.assertIn('error',employee('moderate',login='it@example.com',s='demote'))
                self.assertIn('error',admin('moderate',login='admin@gmail.com',s='block'))
                self.assertTrue(admin('moderate',login='it@example.com',s='demote')['done'])
                self.assertEqual(it('state'),{})
                demoted=it('login',login='it@example.com',**{'pass':'IT-password-123'})
                self.assertEqual(demoted['me']['role'],2)
                self.assertEqual(demoted['r'],[])
                self.assertIn('error',it('comment',i=0,name='no',rev=demoted['rev']))
                self.assertTrue(admin('moderate',login='it@example.com',s='signout')['done'])
                self.assertEqual(it('state'),{})
                self.assertEqual(it('login',login='it@example.com',**{'pass':'IT-password-123'})['me']['role'],2)
                self.assertTrue({'signout','demote','approve'} <= {x['action'] for x in admin('audit',s='events')['audit']})
                self.assertEqual(employee('state')['r'][0]['s'],2)
                self.assertEqual(employee('logout'),{})
                self.assertEqual(employee('forgot',login='employee@example.com'),{'resetRequested':True})
                code=re.search(r'Password reset code for employee@example.com: (\d{8})',log.read_text()).group(1)
                self.assertIn('error',employee('reset',login='employee@example.com',code='00000000' if code!='00000000' else '11111111',**{'pass':'New-password-123'}))
                self.assertEqual(employee('reset',login='employee@example.com',code=code,**{'pass':'New-password-123'}),{'resetDone':True})
                self.assertIn('error',employee('reset',login='employee@example.com',code=code,**{'pass':'New-password-456'}))
                self.assertIn('error',employee('login',login='employee@example.com',**{'pass':'Employee-123'}))
                self.assertEqual(employee('login',login='EMPLOYEE@example.com',**{'pass':'New-password-123'})['me']['role'],2)
                self.assertEqual(employee('logout'),{})
                self.assertEqual(employee('state'),{})
            finally:
                proc.terminate(); proc.wait(timeout=5); out.close()

    def test_migration(self):
        old_db=server.DB
        with tempfile.TemporaryDirectory() as tmp:
            server.DB=Path(tmp)/'old.sqlite'
            try:
                with server.connect() as db:
                    db.executescript('\n'.join(p.read_text() for p in sorted((server.ROOT/'drizzle').glob('*.sql')))+'\nPRAGMA user_version=1;')
                    salt,hashed=server.password_hash('Original-password-123')
                    db.execute('INSERT INTO accounts(login,name,role,salt,hash) VALUES(?,?,?,?,?)',('дарын жексенбаев','Дарын Жексенбаев',0,salt,hashed))
                    db.execute('INSERT INTO records VALUES(1,?,1)',(json.dumps(server.seed()),))
                server.init_db()
                with server.connect() as db:
                    row=db.execute('SELECT * FROM accounts WHERE role=0').fetchone()
                    self.assertEqual(row['login'],'admin@gmail.com')
                    self.assertNotEqual(row['hash'],hashed)
                    result,_=server.api(db,{'op':'login','login':'admin@gmail.com','pass':'admin1234'},'')
                    self.assertEqual(result['me']['role'],0)
                    new_salt,new_hash=server.password_hash('Changed-password-123')
                    db.execute('UPDATE accounts SET salt=?,hash=? WHERE role=0',(new_salt,new_hash))
                server.init_db()
                with server.connect() as db:
                    self.assertEqual(db.execute('SELECT hash FROM accounts WHERE role=0').fetchone()['hash'],new_hash)
            finally: server.DB=old_db

if __name__=='__main__': unittest.main()
