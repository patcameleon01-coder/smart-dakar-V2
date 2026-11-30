import csv, sys, re, unicodedata, random, string
def norm(s):
    s=unicodedata.normalize('NFD',s); s=''.join(c for c in s if unicodedata.category(c)!='Mn').lower()
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
def q(v):
    v=(v or '').strip(); return 'null' if v=='' else "$q$"+v+"$q$"
def n(v):
    v=(v or '').strip(); return 'null' if v=='' else v.replace(',','.')
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf-8')))
srcs={}
for r in rows: srcs.setdefault(r['source_name'].strip(),r)
random.seed(11)
sv=",\n".join(f"({q(k)},{q(r['source_url'])},{q(r['source_license'])},{r['source_trust']}::smallint,{q(r['source_consulted_on'])}::date)" for k,r in srcs.items())
ev=[]
for r in rows:
    slug=norm(r['name']).replace(' ','-')[:60]+'-'+''.join(random.choices(string.ascii_lowercase+string.digits,k=4))
    ev.append(f"({q(slug)},{q(r['name'])},{q(r['category_slug'])},{q(r['subcategory'])},{q(r['description_fr'])},{q(r['description_en'])},{q(r['address'])},{q(r['neighborhood'])},{q(r['commune'])},{n(r['lat'])}::float8,{n(r['lng'])}::float8,{q(r['phone'])},{q(r['website'])},{q(r['source_name'])},{q(r['source_consulted_on'])}::date)")
print(f"""with s as (
insert into public.sources (name,url,license_terms,trust_level,consulted_on) values
{sv}
on conflict (name) do update set url=excluded.url, license_terms=excluded.license_terms, trust_level=excluded.trust_level, consulted_on=excluded.consulted_on
returning id,name)
insert into public.establishments (slug,name,category_id,subcategory,description_fr,description_en,address,neighborhood,commune,lat,lng,phone,website,source_id,source_checked_on,status,verification)
select v.slug,v.name,c.id,v.sub,v.dfr,v.den,v.addr,v.nb,v.com,v.lat,v.lng,v.ph,v.web,s.id,v.chk,'draft','unverified'
from (values
{",\n".join(ev)}
) as v(slug,name,cat,sub,dfr,den,addr,nb,com,lat,lng,ph,web,src,chk)
join public.categories c on c.slug=v.cat
join s on s.name=v.src
on conflict do nothing;""")
