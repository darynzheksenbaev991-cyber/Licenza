"""Licenza: Python 3 + SQLite. No external packages are required."""
import argparse
import base64
import hashlib
import hmac
import json
import os
import re
import getpass
import secrets
import sqlite3
import time
import unicodedata
from datetime import datetime, timedelta, timezone, date as Date
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get('LICENZA_DB', ROOT / 'demo.sqlite'))
ADMIN = 'admin@gmail.com'
DEMO_ADMIN_PASSWORD = 'admin1234'
EMAIL_ERROR = 'Дұрыс email енгізіңіз|Введите корректный email|Enter a valid email address'
RESET_ERROR = 'Код қате немесе мерзімі өткен|Код неверен или просрочен|Invalid or expired code'
RESET_MS = 10 * 60 * 1000
COOKIE = 'demoLic'
SESSION_MS = 8 * 60 * 60 * 1000
INVALID = 'Қате деректер|Некорректные данные|Invalid data'
DENIED = 'Рұқсат жоқ|Нет доступа|Access denied'
PASSWORD_ERROR = 'Құпиясөз 8–128 таңба болуы керек.|Пароль должен содержать 8–128 символов.|Password must contain 8–128 characters.'
STALE = 'Бетті жаңартыңыз|Обновите страницу|Please refresh the page'

class ApiError(Exception):
    pass

def require(condition, message=INVALID):
    if not condition:
        raise ApiError(message)

def today(offset=0):
    return (datetime.now(timezone(timedelta(hours=5))).date() + timedelta(days=offset)).isoformat()

def clock():
    return int(time.time() * 1000)

def normalize(value):
    require(isinstance(value, str))
    return ' '.join(unicodedata.normalize('NFC', value).split())

def email_login(value):
    require(isinstance(value, str), EMAIL_ERROR)
    value = value.strip().lower()
    require(len(value) <= 254 and re.fullmatch(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+", value), EMAIL_ERROR)
    return value


def rename_login(db, old, new):
    if old == new: return
    require(not db.execute('SELECT 1 FROM accounts WHERE login=?', (new,)).fetchone(), 'Email бос емес|Email уже занят|Email is already taken')
    db.execute('UPDATE accounts SET login=? WHERE login=?', (new,old))
    for table in ('activity','notices','feed'):
        db.execute(f'UPDATE {table} SET login=? WHERE login=?', (new,old))
    db.execute('DELETE FROM sessions WHERE login=?', (old,))
    db.execute('DELETE FROM password_resets WHERE login=?', (old,))
    rec=db.execute('SELECT data FROM records WHERE id=1').fetchone()
    if rec:
        data=json.loads(rec['data'])
        for req in data['r']:
            if req.get('owner')==old: req['owner']=new
        db.execute('UPDATE records SET data=?,rev=rev+1 WHERE id=1', (json.dumps(data,ensure_ascii=False),))


def digest(password, salt):
    return base64.b64encode(hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)).decode()

def password_hash(password):
    require(isinstance(password, str) and 8 <= len(password) <= 128, PASSWORD_ERROR)
    salt = secrets.token_hex(16)
    return salt, digest(password, salt)

def connect():
    db = sqlite3.connect(DB, timeout=15)
    db.row_factory = sqlite3.Row
    return db

def seed():
    names = ['Microsoft 365','Adobe Photoshop','AutoCAD','Figma','Visual Studio','Windows 11','Adobe Illustrator','Zoom']
    people = ['Аружан Серік','Данияр Асқар','Айдана Мұрат','Нұрлан Әли','Мадина Ермек']
    licenses = [dict(n=n,total=t,used=u,end=today(d)) for n,t,u,d in zip(names,[80,24,20,30,26,50,10,8],[64,18,13,22,16,41,6,4],[140,22,180,12,240,310,56,90])]
    requests = [dict(a=a,user=people[i%5],day=today(-(i//2)),pc=f'PC-{201+i}',s=s) for i,(a,s) in enumerate(zip([0,1,2,3,4,5,6,7,0,3,5,2],[0,1,2,0,2,3,0,1,0,2,0,2]))]
    return dict(l=licenses,r=requests)

def init_db():
    with connect() as db:
        if not db.execute('PRAGMA user_version').fetchone()[0]:
            script = '\n'.join(p.read_text(encoding='utf-8') for p in sorted((ROOT/'drizzle').glob('*.sql')))
            db.executescript('BEGIN;\n'+script+'\nPRAGMA user_version=1;\nCOMMIT;')
        db.execute('CREATE TABLE IF NOT EXISTS password_resets(login TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, expires INTEGER NOT NULL, issued INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)')
        db.execute('CREATE TABLE IF NOT EXISTS feed(id INTEGER PRIMARY KEY,login TEXT,kind TEXT,body TEXT,sent INTEGER,seen INTEGER DEFAULT 0)')
        db.execute('CREATE UNIQUE INDEX IF NOT EXISTS unique_expiry ON feed(login,kind,body) WHERE kind IN ("soon","expired")')
        admin=db.execute('SELECT login FROM accounts WHERE role=0').fetchone()
        password = os.environ.get('LICENZA_ADMIN_PASSWORD') or DEMO_ADMIN_PASSWORD
        if admin:
            rename_login(db,admin['login'],ADMIN)
            # One-time upgrade: reset the administrator only, not other accounts or records.
            if db.execute('PRAGMA user_version').fetchone()[0] < 2:
                salt, hashed = password_hash(password)
                db.execute('UPDATE accounts SET salt=?,hash=?,fail=0,untilTime=0,blocked=0 WHERE login=?',(salt,hashed,ADMIN))
                db.execute('DELETE FROM sessions WHERE login=?',(ADMIN,))
                db.execute('DELETE FROM password_resets WHERE login=?',(ADMIN,))
        else:
            salt, hashed = password_hash(password)
            db.execute('INSERT INTO accounts(login,name,role,salt,hash) VALUES(?,?,?,?,?)',(ADMIN,'Дарын Жексенбаев',0,salt,hashed))
        db.execute('INSERT OR IGNORE INTO records VALUES(1,?,1)',(json.dumps(seed(),ensure_ascii=False),))
        db.execute('PRAGMA user_version=2')


def api(db, body, token):
    """Process one API request, preserving the original frontend protocol."""
    require(isinstance(body, dict))
    op=body.get('op'); now=clock(); cookie=None
    def q(sql,*args): return db.execute(sql,args)
    def one(sql,*args):
        row=q(sql,*args).fetchone()
        return dict(row) if row else None
    def event(login,action): q('INSERT INTO activity(login,action,happened) VALUES(?,?,?)',login,action,now)
    def free(x): return x['end']>=today() and x['used']<x['total']
    def index(key,items):
        i=body.get(key)
        require(type(i) is int and 0<=i<len(items))
        return i
    def text_field(key,maxlen):
        v=body.get(key)
        require(isinstance(v,str) and 0<len(v.strip())<=maxlen)
        return v.strip()
    if op=='forgot':
        login=email_login(body.get('login'))
        u=one('SELECT blocked FROM accounts WHERE login=?',login)
        previous=one('SELECT issued FROM password_resets WHERE login=?',login)
        if u and not u['blocked'] and (not previous or now-previous['issued']>=60000):
            code=f'{secrets.randbelow(100000000):08d}'
            salt,hashed=password_hash(code)
            q('INSERT OR REPLACE INTO password_resets VALUES(?,?,?,?,?,0)',login,salt,hashed,now+RESET_MS,now)
            # Local-only demonstration: never return recovery codes to the browser.
            print(f'Password reset code for {login}: {code} (valid 10 minutes)',flush=True)
        return {'resetRequested':True},None
    if op=='reset':
        login=email_login(body.get('login')); code=body.get('code')
        reset=one('SELECT * FROM password_resets WHERE login=?',login)
        u=one('SELECT blocked FROM accounts WHERE login=?',login)
        valid=reset and u and not u['blocked'] and reset['expires']>now and reset['attempts']<5
        if not valid or not isinstance(code,str) or not re.fullmatch(r'[0-9]{8}',code) or not hmac.compare_digest(digest(code,reset['salt']),reset['hash']):
            if valid: q('UPDATE password_resets SET attempts=attempts+1 WHERE login=?',login)
            return {'error':RESET_ERROR},None
        salt,hashed=password_hash(body.get('pass'))
        q('UPDATE accounts SET salt=?,hash=?,fail=0,untilTime=0 WHERE login=?',salt,hashed,login)
        q('DELETE FROM password_resets WHERE login=?',login)
        q('DELETE FROM sessions WHERE login=?',login)
        event(login,'reset')
        return {'resetDone':True},''
    if op in ('register','login'):
        login=email_login(body.get('login')); name=login; password=body.get('pass')
        u=one('SELECT * FROM accounts WHERE login=?',login)
        if op=='register':
            require(not u and login!=ADMIN,'Бұл логин бос емес|Этот логин занят|This login is already taken')
            salt, hashed=password_hash(password)
            q('INSERT INTO accounts(login,name,role,salt,hash) VALUES(?,?,?,?,?)',login,name,2,salt,hashed)
            event(login,'register')
        else:
            valid=u and u['untilTime']<=now and isinstance(password,str) and len(password)<=128 and hmac.compare_digest(digest(password,u['salt']),u['hash'])
            if not valid:
                if u and u['untilTime']<=now:
                    q('UPDATE accounts SET fail=(fail+1)%5,untilTime=CASE WHEN fail>=4 THEN ? ELSE 0 END WHERE login=?',now+60000,login)
                return {'error':'Логин немесе құпиясөз қате|Неверный логин или пароль|Incorrect login or password'},None
            require(not u['blocked'],'Аккаунтыңыз бұғатталған|Ваш аккаунт заблокирован|Your account is blocked')
        token=secrets.token_hex(32); cookie=token
        q('UPDATE accounts SET fail=0,untilTime=0 WHERE login=?',login)
        q('DELETE FROM sessions WHERE expires<?',now)
        q('INSERT INTO sessions VALUES(?,?,?,?)',token,login,now+SESSION_MS,'public')
        event(login,'login')
    if op=='logout':
        q('DELETE FROM sessions WHERE token=?',token)
        return {},''
    me=one('SELECT a.login,a.role,a.name FROM accounts a JOIN sessions b ON a.login=b.login WHERE b.token=? AND b.visitor=? AND a.blocked=0 AND b.expires>?',token,'public',now)
    if not me: return {},None
    role=me['role']
    def news():
        return [dict(row) for row in q('SELECT * FROM feed WHERE login=? ORDER BY id DESC LIMIT 100',me['login'])]
    def notify(kind,body,owner=None):
        for row in q('SELECT login FROM accounts WHERE blocked=0 AND (role<>2 OR login=?)',owner).fetchall():
            q('INSERT INTO feed(login,kind,body,sent) VALUES(?,?,?,?)',row[0],kind,body,now)
    if op=='readFeed':
        require(type(body.get('last')) is int)
        q('UPDATE feed SET seen=1 WHERE login=? AND id<=?',me['login'],body['last'])
        return dict(inbox=news()),None
    if op in ('ping','seen'):
        if op=='seen': q('UPDATE notices SET seen=1 WHERE login=? AND id=?',me['login'],body.get('i'))
        return dict(alive=True,feed=news(),version=one('SELECT rev FROM records WHERE id=1')['rev'],notice=one('SELECT id,body,sent FROM notices WHERE login=? AND seen=0 ORDER BY id LIMIT 1',me['login'])),cookie
    if op=='moderate':
        require(role==0,DENIED)
        login=normalize(body.get('login','')).lower(); s=body.get('s')
        target=one('SELECT role FROM accounts WHERE login=?',login)
        require(target and target['role']!=0)
        if s=='warn': q('INSERT INTO notices(login,body,sent) VALUES(?,?,?)',login,text_field('name',500),now)
        elif s in ('block','unblock'):
            q('UPDATE accounts SET blocked=? WHERE login=?',int(s=='block'),login)
            if s=='block':
                q('DELETE FROM sessions WHERE login=?',login)
                q('DELETE FROM password_resets WHERE login=?',login)
        elif s=='signout':
            q('DELETE FROM sessions WHERE login=?',login)
        elif (s=='approve' and target['role']==2) or (s=='demote' and target['role']==1):
            q('UPDATE accounts SET role=? WHERE login=?',1 if s=='approve' else 2,login)
            q('DELETE FROM sessions WHERE login=?',login)
        else: raise ApiError(INVALID)
        if s=='warn': q('INSERT INTO feed(login,kind,body,sent) VALUES(?,?,?,?)',login,'warning',body['name'],now)
        event(login,s)
        return {'done':True},cookie
    if op=='audit':
        require(role==0,DENIED)
        i=body.get('i'); offset=i if type(i) is int and 0<=i<=10000000 else 0
        if body.get('s')=='users':
            sql="SELECT a.login,a.blocked,a.name,a.role,(SELECT MAX(happened) FROM activity WHERE login=a.login AND action='login') AS lastLogin,(SELECT MIN(happened) FROM activity WHERE login=a.login AND action='register') AS happened FROM accounts a ORDER BY lastLogin DESC,a.login"
        else:
            sql='SELECT a.name,a.role,h.action,h.happened FROM activity h JOIN accounts a ON a.login=h.login ORDER BY h.id DESC'
        rows=[dict(x) for x in q(sql+' LIMIT 21 OFFSET ?',offset)]
        return dict(audit=rows[:20],more=len(rows)>20),cookie
    if op=='password':
        salt,hashed=password_hash(body.get('pass'))
        q('UPDATE accounts SET hash=?,salt=? WHERE login=?',hashed,salt,me['login'])
        q('DELETE FROM sessions WHERE login=? AND token<>?',me['login'],token)
        q('DELETE FROM password_resets WHERE login=?',me['login'])
    record=one('SELECT * FROM records WHERE id=1'); data=json.loads(record['data']); l,r=data['l'],data['r']; rev=record['rev']
    devices=data.setdefault('devices',{f'PC-{i}':('205' if i<=206 else '206') for i in range(201,213)})
    for item in r: devices.setdefault(item['pc'],'')
    allowed={x['pc'] for x in r if x.get('owner')==me['login']} if role==2 else set(devices)
    if op in ('request','change','license','comment','device'):

        require(type(body.get('rev')) is int and body['rev']==rev,STALE)
        if op=='device':
            require(role==0,DENIED)
            pc=text_field('pc',48)
            require(len(pc.encode())<=144)
            devices[pc]=text_field('room',12)
        elif op=='request':
            a=index('a',l); require(free(l[a])); pc=text_field('pc',48)
            devices.setdefault(pc,'')
            notify('new',pc+' · '+l[a]['n'],me['login'])
            r.insert(0,dict(a=a,user=me['name'],owner=me['login'],pc=pc,s=0,day=today()))
        elif op=='license':
            require(role==0,DENIED)
            new='i' not in body
            x={'used':0} if new else l[index('i',l)]
            n=text_field('n',48); end=body.get('end'); total=body.get('total')
            require(type(total) is int or isinstance(total,str) and total.isascii() and total.isdigit() and len(total)<=16)
            total=int(total); require(max(1,x['used'])<=total<=9007199254740991)
            require(isinstance(end,str) and len(end)==10)
            try: require(Date.fromisoformat(end).isoformat()==end)
            except ValueError: raise ApiError(INVALID)
            x.update(n=n,total=total,end=end)
            if new: l.append(x)
        else:
            require(role!=2,DENIED)
            x=r[index('i',r)]
            if op=='comment': x.setdefault('notes',[]).append(dict(by=me['name'],at=now,text=text_field('name',600)))
            else:
                s=body.get('s'); require(type(s) is int)
                if x['s']==1 and s==4: x.update(assignee=me['name'],accepted=now)
                elif x['s']==4 and s==5: x.update(started=now)
                elif x['s']==5 and s==2 and free(l[x['a']]):
                    l[x['a']]['used']+=1; x.update(finished=now,installer=me['name'],software=l[x['a']]['n'])
                else: require(role==0 and x['s']==0 and s in (1,3),DENIED)
                x['s']=s
            notify('comment' if op=='comment' else str(x['s']),x['pc']+' · '+l[x['a']]['n'],x.get('owner'))
        require(q('UPDATE records SET data=?,rev=rev+1 WHERE rev=?',json.dumps(data,ensure_ascii=False),rev).rowcount==1,STALE)
        rev+=1
    elif op not in ('state','login','register','password'): raise ApiError(INVALID)
    if role!=2:
        for app in l:
            if app['end']<=today(30):
                q('INSERT OR IGNORE INTO feed(login,kind,body,sent) VALUES(?,?,?,?)',me['login'],'expired' if app['end']<today() else 'soon',app['n']+' · '+app['end'],now)
    return dict(me=me,feed=news(),devices={k:v for k,v in devices.items() if role!=2 or k in allowed},l=l,r=[x for x in r if x.get('owner')==me['login']] if role==2 else r,rev=rev),cookie

class Handler(BaseHTTPRequestHandler):
    def reply(self, data, status=200, content_type='application/json; charset=utf-8', cookie=None):
        if isinstance(data,dict): data=json.dumps(data,ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type',content_type)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        if cookie is not None:
            self.send_header('Set-Cookie',f'{COOKIE}={cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age={28800 if cookie else 0}')
        self.end_headers(); self.wfile.write(data)
    def local(self):
        port=self.server.server_port
        allowed={f'127.0.0.1:{port}',f'localhost:{port}'}
        return self.headers.get('Host') in allowed and (not self.headers.get('Origin') or self.headers['Origin'] in {'http://'+h for h in allowed})
    def do_GET(self):
        if not self.local(): return self.reply({},403)
        files={'/tools.js':('tools.js','text/javascript; charset=utf-8'),'/':('index.html','text/html; charset=utf-8'),'/index.html':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript; charset=utf-8')}
        path=urlsplit(self.path).path
        if path not in files: return self.reply({},404)
        file,mime=files[path]; self.reply((ROOT/file).read_bytes(),content_type=mime)
    def do_POST(self):
        if not self.local() or self.headers.get('Sec-Fetch-Site')=='cross-site': return self.reply({},403)
        if self.path!='/api': return self.reply({},404)
        if self.headers.get_content_type()!='application/json': return self.reply({},415)
        try:
            size=int(self.headers.get('Content-Length','0')); require(0<size<=65536)
            body=json.loads(self.rfile.read(size)); c=SimpleCookie(); c.load(self.headers.get('Cookie','')); token=c[COOKIE].value if COOKIE in c else ''
            db=connect()
            try:
                with db:
                    db.execute('BEGIN IMMEDIATE')
                    result,cookie=api(db,body,token)
            finally: db.close()
            self.reply(result,cookie=cookie)
        except ApiError as e: self.reply({'error':str(e)})
        except (ValueError,TypeError): self.reply({'error':INVALID})
        except Exception as e:
            print('API error:',type(e).__name__,str(e),flush=True)
            self.reply({'error':'Сұрау орындалмады|Не удалось выполнить запрос|The request could not be completed'})

def main():
    parser=argparse.ArgumentParser(description='Licenza local Python server')
    parser.add_argument('--port',type=int,default=8787)
    parser.add_argument('--set-email',nargs=2,metavar=('OLD_LOGIN','NEW_EMAIL'),help='Migrate an existing account to an email without changing its password')
    parser.add_argument('--set-admin-password',action='store_true',help='Set the admin password interactively')
    args=parser.parse_args()
    try:
        init_db()
        if args.set_email:
            old=normalize(args.set_email[0]).lower(); new=email_login(args.set_email[1])
            with connect() as db:
                require(db.execute('SELECT 1 FROM accounts WHERE login=? AND role<>0',(old,)).fetchone(),'Account not found or administrator account')
                rename_login(db,old,new)
            print('Account email updated. Password unchanged.'); return
        if args.set_admin_password:
            password=getpass.getpass('Administrator password: ')
            require(password==getpass.getpass('Repeat password: '),'Passwords do not match')
            salt,hashed=password_hash(password)
            with connect() as db:
                db.execute('UPDATE accounts SET salt=?,hash=?,fail=0,untilTime=0 WHERE login=?',(salt,hashed,ADMIN))
                db.execute('DELETE FROM sessions WHERE login=?',(ADMIN,))
                db.execute('DELETE FROM password_resets WHERE login=?',(ADMIN,))
            print('Administrator password updated.'); return
    except ApiError as e:
        parser.exit(1,str(e)+'\n')
    with ThreadingHTTPServer(('127.0.0.1',args.port),Handler) as server:
        print(f'Licenza: http://127.0.0.1:{args.port}\nAdmin: admin@gmail.com\nCtrl+C — stop',flush=True)
        try: server.serve_forever()
        except KeyboardInterrupt: pass

if __name__=='__main__': main()
