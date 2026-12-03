"""Génère la migration « quartiers et communes officiels » à partir du répertoire ANSD (RGPHAE 2013)."""
import re, sys
SRC = 'supabase/data/ansd_quartiers_dakar_2013.txt'
# commune ANSD (2013) -> commune officielle actuelle (liste vie-publique.sn) ; None = découpée depuis 2013, à trancher par la carte
COMMUNE = {
 'GOREE': 'Gorée', 'PLATEAU': 'Dakar-Plateau', 'MEDINA': 'Médina', 'COLOBANE/FASS/GUEULE TAPEE': 'Gueule Tapée-Fass-Colobane',
 'FANN/POINT E/ AMITIE': 'Fann-Point E-Amitié', 'GRAND DAKAR': 'Grand Dakar', 'BISCUITERIE': 'Biscuiterie', 'HLM': 'H.L.M',
 'HANN/ BEL AIR': 'Hann-Bel Air', 'SICAP LIBERTE': 'Sicap-Liberté', 'DIEUPPEUL DERKLE': 'Dieuppeul-Derklé', 'OUAKAM': 'Ouakam',
 'N’GOR': 'Ngor', 'YOFF': 'Yoff', 'CA.MERMOZ/ SACRE -COEUR': 'Mermoz-Sacré Cœur', 'GRAND YOFF': 'Grand Yoff',
 'PATTE D’OIE': "Patte D'Oie", 'PARCELLES ASSAINIES': 'Parcelles Assainies', 'CAMBERENE': 'Cambérène',
 'YEUMBEUL NORD': 'Yeumbeul Nord', 'YEUMBEUL SUD': 'Yeumbeul Sud', 'MALIKA': 'Malika', 'KEUR MASSAR': None,
 'PIKINE OUEST': 'Pikine Ouest', 'PIKINE EST': 'Pikine Est', 'PIKINE SUD': None, 'DALIFORD': 'Dalifort',
 'DJIDAH THIAROYE KAO': 'Djidah Thiaroye Kao', 'GUINAW RAIL NORD': 'Guinaw Rail Nord', 'GUINAW RAIL SUD': 'Guinaw Rail Sud',
 'THIAROYE /MER': 'Thiaroye sur Mer', 'DIACK SAO': 'Tivaouane-Diacksao', 'DIAMAGUENE/SICAP M’BAO': 'Diamagueune-Sicap Mbao',
 'THIAROYE GARE': 'Thiaroye Gare', 'M’BAO': 'Mbao', 'COM. BARGNY': 'Bargny', 'COM. SEBIKOTANE': 'Sébikotane',
 'COM. DIAMNIADIO': 'Diamniadio', 'COM. JAXAAY PARCELLE NIAKOUL RAP': 'Jaxaay-Parcelles', 'COM. SANGALKAM': 'Sangalkam',
 'COM. SENDOU': 'Sendou', 'YENE': 'Yenne', 'BAMBYLOR': 'Bambilor', 'TIVAOUANE PEULH-NIAGHA': 'Tivaouane Peulh-Niagha',
 'RUFISQUE CENTRE (NORD)': 'Rufisque Nord', 'RUFISQUE  EST': 'Rufisque Est', 'RUFISQUE OUEST': 'Rufisque Ouest',
 'GOLF SUD': 'Golf Sud', 'SAM  NOTAIRE': 'Sam Notaire', 'N’DIAREME LIMAMOULAYE': 'Ndiarème Limamoulaye',
 'WAKHINANE NIMZATT': 'Wakhinane Nimzatt', 'MEDINA GOUNASS': 'Médina Gounass',
}
DEPT_OF_UNSPLIT = {'KEUR MASSAR': 'Keur Massar', 'PIKINE SUD': 'Pikine'}
ACR = set('''HLM SICAP ASECNA BCEAO BECEAO SONATEL SENELEC CPI CSE SHS SDE RTS SDV CDE PTT TSF ISRA APECSY ICOTAF ZAC UCAD IRD CHS MECS MTOA
ADE SAR AGETIP ENSUT SOBOA SOCABEG SAGEF SIPRES SOPRIM SAPCO SAFCO DPV SODEVA SONES SATS SAPI CAPEC CICES VDN RIP SOTRAC SOTIBA SONACOS
CONACHAP PAMECAS NOSOCO ORSTOM LONASE SOCOCIM KOCHAPEC SAPEM ISENCO PROMOCAP SAGAM SORES SICA TSF H1 H2 H3 AB EX'''.split())
ROMAN = re.compile(r'^(?=[IVXL]+$)(X{0,4})(IX|IV|V?I{0,3})$')
def pretty(s):
    s = re.sub(r'\s+', ' ', s.strip())
    out = []
    for w in s.split(' '):
        core = w.strip('()')
        if ROMAN.match(core) or core in ACR or re.match(r'^[IVX]+[AB]$', core):
            out.append(w)
        elif core.lower() in ('de', 'des', 'du', 'la', 'le', 'et', 'sur', 'ere', 'e'):
            out.append(w.lower())
        else:
            out.append('-'.join("'".join(p[:1].upper() + p[1:].lower() for p in seg.split("'")) for seg in w.split('-')))
    r = ' '.join(out)
    return r[0].upper() + r[1:]
def q(s): return "'" + s.replace("'", "''") + "'"
rows, seen = [], set()
for line in open(SRC, encoding='utf-8').read().strip().split('\n'):
    c, items = line.split(': ', 1)
    if c not in COMMUNE: sys.exit('commune inconnue ' + c)
    for it in items.split('; '):
        it = re.sub(r'\s+', ' ', it.strip())
        if (c, it) in seen: continue
        seen.add((c, it))
        rows.append((c, COMMUNE[c], DEPT_OF_UNSPLIT.get(c), it, pretty(it)))
print(f'-- {len(rows)} quartiers', file=sys.stderr)
vals = ',\n'.join(f"  ({q(a)}, {q(b) if b else 'null'}, {q(d) if d else 'null'}, {q(r)}, {q(p)})" for a, b, d, r, p in rows)
open('/tmp/ansd_values.sql', 'w').write(vals)
