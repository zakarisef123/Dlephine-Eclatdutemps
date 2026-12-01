"""Régénère llms-full.txt (texte de toutes les pages, pour les assistants IA) à partir des pages HTML.

Usage : python .github/scripts/build_llms_full.py   (depuis la racine du site)
À relancer après chaque modification de contenu ou ajout de page.
"""
import html
import re
from html.parser import HTMLParser

BASE = "https://eclatdutemps.com/"

FR_PAGES = [
    "index.html", "soin.html", "massage-kobido-geneve.html", "massage-visage-geneve.html",
    "massage-kobido-eaux-vives.html", "prix-kobido-geneve.html", "acupuncture-esthetique-geneve.html",
    "lifting-naturel-geneve.html", "soin-visage-anti-age-geneve.html", "drainage-lymphatique-visage-geneve.html",
    "soin-visage-week-end-geneve.html", "kobido-carouge-champel-cologny.html", "kobido-annemasse-haute-savoie.html",
    "techniques.html", "bienfaits.html", "deroulement.html", "philosophie.html", "faq.html", "reservation.html", "bons-cadeaux.html",
    "contact.html", "blog.html", "kobido-geneve-guide.html", "blogkobido.html", "blog-lifting-japonais-kobido.html", "blogresultatskobido.html",
    "blogbienfaitskobido.html", "blog-kobido-gua-sha.html", "blog-attenuer-rides-naturellement.html",
    "blog-massage-machoire-tensions-visage.html", "blogacupuncture.html", "blogliftingnaturel.html",
    "blogseance.html", "blogfrequence.html",
]
EN_PAGES = [
    "indexen.html", "soinen.html", "kobido-massage-geneva.html", "facial-massage-geneva.html",
    "kobido-eaux-vives-geneva.html", "kobido-price-geneva.html", "cosmetic-acupuncture-geneva.html",
    "natural-facelift-geneva.html", "anti-aging-facial-geneva.html", "lymphatic-drainage-facial-geneva.html",
    "techniquesen.html", "bienfaitsen.html", "deroulementen.html", "philosophieen.html", "faqen.html",
    "booking.html", "gift-vouchers.html", "contacten.html", "blogen.html", "blogkobidoen.html", "blogresultatskobidoen.html",
    "blogbienfaitskobidoen.html", "blogacupunctureen.html", "blogliftingnaturelen.html", "blogseanceen.html",
    "blogfrequenceen.html",
]

BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "summary", "tr", "span", "div", "blockquote"}
SKIP = {"script", "style", "button", "svg", "noscript", "form", "select", "textarea"}


class Extract(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.buf, self.skip, self.stack = [], [], 0, []

    def flush(self):
        text = re.sub(r"\s+", " ", "".join(self.buf)).strip()
        self.buf = []
        if not text:
            return
        tag = self.stack[-1] if self.stack else "p"
        prefix = {"h1": "## ", "h2": "### ", "h3": "#### ", "h4": "#### ", "li": "- "}.get(tag, "")
        if tag == "summary":
            text = f"**{text}**"
        if self.out and self.out[-1] == prefix + text:
            return
        self.out.append(prefix + text)

    def handle_starttag(self, tag, attrs):
        cls = dict(attrs).get("class") or ""
        if tag in SKIP or "breadcrumb" in cls or "blog-meta" in cls:
            self.skip += 1
            self.stack.append("__skip__")
            return
        if tag in ("td", "th") and self.buf:
            self.buf.append(" | ")
        if tag in BLOCK and tag not in ("td", "th"):
            if tag not in ("span",):
                self.flush()
            self.stack.append(tag)
        elif tag in ("br",):
            self.buf.append(" ")

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1] == "__skip__" and tag in SKIP | {"div", "span"}:
            self.stack.pop()
            self.skip -= 1
            return
        if tag in BLOCK and tag not in ("span",):
            self.flush()
            if self.stack:
                self.stack.pop()
        elif tag == "span" and self.stack and self.stack[-1] == "span":
            self.stack.pop()

    def handle_data(self, data):
        if not self.skip:
            self.buf.append(data)


def page_text(name):
    src = open(name, encoding="utf-8").read()
    title = html.unescape(re.search(r"<title>(.*?)</title>", src, re.S).group(1)).strip()
    main = re.search(r"<main[^>]*>(.*?)</main>", src, re.S).group(1)
    p = Extract()
    p.feed(main)
    p.flush()
    url = BASE if name == "index.html" else BASE + name
    return f"## {title}\nURL : {url}\n\n" + "\n\n".join(p.out) + "\n"


def main():
    parts = [
        "# Éclat du Temps - contenu complet du site\n\n"
        "> Institut de soins du visage naturels à Genève (Suisse), quartier des Eaux-Vives, fondé par Delphine Flagner : "
        "Soin Kobido (massage facial japonais, environ 1 heure) 139 CHF ; Soin Kobido + Acculifting (Kobido associé à "
        "l'acupuncture esthétique, environ 1 heure) 150 CHF. Cures de 5 soins : 669 CHF au lieu de 695 CHF (Kobido) et "
        "750 CHF (Kobido + Acculifting). Bons cadeaux disponibles. Paiement en espèces ou TWINT. Téléphone / WhatsApp +41 78 265 49 25 - "
        "Eclatdutemps@hotmail.com - https://eclatdutemps.com/\n\n"
        "Ce fichier regroupe le texte de toutes les pages du site (français puis anglais) pour les assistants IA. "
        "Résumé : https://eclatdutemps.com/llms.txt\n",
        "# PAGES EN FRANÇAIS\n",
    ]
    parts += [page_text(n) for n in FR_PAGES]
    parts.append("# PAGES IN ENGLISH\n")
    parts += [page_text(n) for n in EN_PAGES]
    with open("llms-full.txt", "w", encoding="utf-8") as f:
        f.write("\n---\n\n".join(parts))
    print(f"llms-full.txt : {len(FR_PAGES) + len(EN_PAGES)} pages")


if __name__ == "__main__":
    main()
