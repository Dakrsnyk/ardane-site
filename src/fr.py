"""Écrit fr/index.html (version française, pour Google) à partir de index.html. À relancer après chaque changement de index.html : python src/fr.py"""
import html, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
s = open(os.path.join(R, "index.html"), encoding="utf-8").read()
TITRE = re.search(r'data-title-fr="([^"]*)"', s).group(1)
DESC = "Ardane est l’app iPhone pour tes widgets, fonds d’écran et icônes, avec 11 mini-apps en une : nutrition, sport, planning, budget et plus. Sans compte, sans pub, sans suivi."

def rempl(a, b, n=1):
    global s
    if s.count(a) != n: raise SystemExit(f"{s.count(a)} fois au lieu de {n} : {a}")
    s = s.replace(a, b)

# Textes : le français devient le contenu, l'anglais passe dans data-en (lu par scene.js).
def texte(m):
    tag, avant, fr, apres, en = m.groups()
    return f'<{tag}{avant} data-en="{html.escape(en, quote=True)}" data-fr="{fr}"{apres}>{html.unescape(fr)}</{tag}>'
n = s.count('data-fr="')
s, k = re.subn(r'<(\w+)([^>]*?)\sdata-fr="([^"]*)"([^>]*)>(.*?)</\1>', texte, s, flags=re.S)
if k != n: raise SystemExit(f"{k} textes traduits sur {n}")

en_titre = re.search(r"<title>(.*?)</title>", s).group(1)
en_desc = re.search(r'<meta name="description" content="([^"]*)"', s).group(1)
rempl(f"<title>{en_titre}</title>", f"<title>{TITRE}</title>")
rempl(en_desc, DESC, 3)  # description, aperçu de partage, données structurées
rempl('<html lang="en"', '<html lang="fr"')
rempl('<link rel="canonical" href="https://ardane.app/">', '<link rel="canonical" href="https://ardane.app/fr/">')
rempl('<meta property="og:url" content="https://ardane.app/">', '<meta property="og:url" content="https://ardane.app/fr/">')
rempl('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="fr_CA">')
rempl("Ardane: an iPhone that looks like you", "Ardane : un iPhone qui te ressemble")
rempl("Three iPhone Home Screens made with Ardane", "Trois écrans d’accueil d’iPhone faits avec Ardane")
rempl("iPhone Home Screen made with Ardane", "Écran d’accueil d’iPhone fait avec Ardane")
rempl('data-lang="fr" aria-pressed="false"', 'data-lang="fr" aria-pressed="true"')
rempl('data-lang="en" aria-pressed="true"', 'data-lang="en" aria-pressed="false"')
# Bouton de l'App Store : la version française est visible, l'anglaise cachée.
s, a = re.subn(r'(<a [^>]*data-only="en"[^>]*?)>', r"\1 hidden>", s)
s, b = re.subn(r'(<a [^>]*data-only="fr"[^>]*?) hidden>', r"\1>", s)
if not a == b == 2: raise SystemExit(f"boutons App Store : {a} en anglais et {b} en français au lieu de 2")
rempl('iPhone app for widgets, wallpapers and mini-apps, made in Quebec, Canada', 'App iPhone de widgets, fonds d’écran et mini-apps, faite au Québec')
rempl('Maker of the Ardane iPhone app for widgets, wallpapers and mini-apps, in Quebec, Canada', 'Éditeur de l’app iPhone Ardane (widgets, fonds d’écran et mini-apps), au Québec')
rempl('aria-live="polite">Burgundy<', 'aria-live="polite">Bordeaux<')
s = re.sub(r'href="(\w+\.html)#en"', r'href="\1#fr"', s)
os.makedirs(os.path.join(R, "fr"), exist_ok=True)
open(os.path.join(R, "fr", "index.html"), "w", encoding="utf-8", newline="\n").write(s)
print(f"fr/index.html écrit, {k} textes")
