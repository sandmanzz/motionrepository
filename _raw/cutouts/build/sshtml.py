p="/Users/chandra/StockMotion/motions/scatter-stats/index.html"; s=open(p).read()
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
cut("    html, body { margin: 0; background: var(--ss-bg)","  </style>",'''    html, body { margin: 0; background: var(--ss-bg); }
    .demo-nav { position: fixed; inset: 0 0 auto; z-index: 50; display: flex; justify-content: space-between; padding: 24px 40px; font: 600 15px var(--ss-font); mix-blend-mode: difference; color: #fff; pointer-events: none; }
    .demo-nav nav { display: flex; gap: 48px; }
    @media (max-width: 767px) { .demo-nav { padding: 20px; } .demo-nav nav { display: none; } }
''')
s=s.replace('  <div class="demo-hint">Scroll ↓</div>\n\n','').replace('  <div class="demo-end">— END OF DEMO —</div>\n\n','')
top=lambda t:f'<a class="ss-top" href="#" data-top>{t}</a>'
s=s.replace('''  <div data-motion>
    <section class="ss-scatterSec">''','''  <div data-motion class="sso">
    <header class="ss-open">
      <img src="assets/team-1.webp" alt="Four people from the studio laughing around a worktable">
      <div class="ss-open__in">
        <h1>Numbers, and the people inside them.</h1>
        <p>Independent design studio. Fourteen years, one long table.</p>
      </div>
    </header>

    <section class="ss-scatterSec">''',1)
s=s.replace('''      </div>
    </section>
  </div>
  <!-- ====== MOTION: end of copy ====== -->''','''      </div>
    </section>

    <footer class="ss-close">
      <img src="assets/team-3.webp" alt="The studio at work under a wall of pinned drawings">
      <div class="ss-close__in">
        <h2>Number 84 could be yours.</h2>
        <p>Tell us what it is, what it should do and when it has to exist.</p>
        <p class="ss-close__act"><a class="ss-btn" href="#">Start a project <span>→</span></a>'''+top("Back to the top")+'''</p>
      </div>
    </footer>
  </div>
  <!-- ====== MOTION: end of copy ====== -->''',1)
s=s.replace("same structure; data-texture images (photos clamped to the card colour) are made in variants.js","same scatter and counter, own layout; assets/in-* are photos clamped to the card colour")
def panel(cls,img,alt,h,t,b,extra=""):
    return f'''          <article class="ss-panel {cls}" data-panel>
            <div class="ss-panel__pic"><img src="assets/{img}.webp" alt="{alt}"></div>
            <div class="ss-panel__say">
              <h2 class="ss-h" data-lines>{h}</h2>
              <p class="ss-p" data-lines>{t}</p>
              <a class="ss-btn" href="#">{b} <span>→</span></a>
            </div>
          </article>
'''
food='''  <template data-variant="food">
    <div data-motion class="ssf">
      <header class="ssf-open">
        <h1>Take a<br>number.</h1>
        <img src="assets/burger-double.webp" alt="A double smash burger">
        <p>Smashed to order, bagged in twelve minutes.<br>The board calls you when it's hot.</p>
      </header>

      <section class="ss-scatterSec ssf-receiptSec">
        <div class="ssf-paper">
          <p class="ssf-paper__head">PATTY CLUB<br>TICKET #0412 · 19:42</p>
          <h3 class="ss-scatter" data-scatter data-spread="900" data-seed="41" data-indent="0">1× Double smash · 1× Fries · 1× Pickles · extra cheese · no onion · pressed thin · crust you can hear · out the door in twelve minutes.</h3>
          <p class="ssf-paper__foot">The kitchen is calling numbers ↓</p>
        </div>
        <img class="ssf-order" src="assets/order-0412.webp" alt="Ticket 0412: a double smash, a cone of fries and a tub of pickles">
      </section>

      <section class="ss-counter ssf-board" data-counter>
        <div class="ss-stick">
'''+panel("ssf-p1","burger-double","The double smash of order 042","Double smash","Extra pickles, cheese on both patties. Bagged with the vent open so the crust stays loud.","Track it")+panel("ssf-p2","order-0118","Order 118: four burgers, two fries and two shakes","Club box for four","Four smashes, two fries, two shakes. Burger Club members skip the line on Fridays.","Join the club")+panel("ssf-p3","order-0207","The last single smash of the night","Last call","The griddle goes cold at two. Number 207 gets the final smash of the night.","Order now")+'''          <div class="ssf-screen">
            <span class="ssf-screen__label">Now serving</span>
            <div class="ss-card">
              <div class="ss-win"></div>
              <div class="ss-win"></div>
              <div class="ss-win"></div>
              <img class="ss-photo" src="assets/in-crust.webp" alt="">
              <img class="ss-photo" src="assets/in-fries.webp" alt="">
              <img class="ss-photo" src="assets/in-sesame.webp" alt="">
            </div>
          </div>
        </div>
        <div class="ss-blocks">
          <div class="ss-block" data-stat="042"></div>
          <div class="ss-block" data-stat="118"></div>
          <div class="ss-block" data-stat="207"></div>
        </div>
      </section>

      <footer class="ssf-close">
        <img src="assets/bag.webp" alt="A folded paper bag, ready to go">
        <div>
          <h2>That was 207.</h2>
          <p>The griddle is off. We light it again at eleven.</p>
          <p class="ss-close__act"><a class="ss-btn" href="#">Order for tomorrow <span>→</span></a>'''+top("Take another number")+'''</p>
        </div>
      </footer>
    </div>
  </template>

'''
fash='''  <template data-variant="fashion">
    <div data-motion class="ssk">
      <header class="ssk-open">
        <img src="assets/rail.webp" alt="A rail with a camel coat, a tartan shirt, a houndstooth coat and a green cardigan">
        <h1>Read the label.<br>Then try it on.</h1>
        <p>Second Seam buys good clothes, mends them by hand and finds the next person they fit.</p>
      </header>

      <section class="ss-scatterSec ssk-labelSec">
        <div class="ssk-ribbon">
          <p class="ssk-ribbon__head">100% wool · 30° · dry flat</p>
          <h3 class="ss-scatter" data-scatter data-spread="1100" data-seed="7" data-indent="0">Made in a small mill, worn by four owners, mended twice, washed cold, dried flat, and still ready for a fifth.</h3>
          <p class="ssk-ribbon__foot">Second Seam</p>
        </div>
      </section>

      <section class="ss-counter ssk-fitting" data-counter>
        <div class="ss-stick">
          <div class="ssk-tag">
            <span class="ssk-tag__size">Size</span>
            <div class="ss-card">
              <div class="ss-win"></div>
              <div class="ss-win"></div>
              <img class="ss-photo" src="assets/in-houndstooth.webp" alt="">
              <img class="ss-photo" src="assets/in-denim.webp" alt="">
              <img class="ss-photo" src="assets/in-tartan.webp" alt="">
            </div>
            <span class="ssk-tag__foot">EU · Second Seam</span>
          </div>
'''+panel("","houndstooth-coat","A long houndstooth wool coat, size 38","The houndstooth coat","Size 38, cut in 1987. One new lining, original buttons. Fits narrow in the shoulder, generous in the sleeve.","Try it on")+panel("","jeans","A pair of straight mid-blue jeans, size 40","The selvedge jeans","Size 40, darned once in red, on the inside where only you will know. Faded by three owners, broken in for a fourth.","Try them on")+panel("","tartan-shirt","A red and navy tartan shirt, size 42","The tartan shirt","Size 42, cuffs turned, collar turned. Brushed cotton for long winters and a second life.","Try it on")+'''        </div>
        <div class="ss-blocks">
          <div class="ss-block" data-stat="38"></div>
          <div class="ss-block" data-stat="40"></div>
          <div class="ss-block" data-stat="42"></div>
        </div>
      </section>

      <footer class="ssk-close">
        <h2>Which one was yours?</h2>
        <ul>
          <li><a href="#"><img src="assets/houndstooth-coat.webp" alt=""><span>Houndstooth coat</span><b>38</b><i>€180</i></a></li>
          <li><a href="#"><img src="assets/jeans.webp" alt=""><span>Selvedge jeans</span><b>40</b><i>€70</i></a></li>
          <li><a href="#"><img src="assets/tartan-shirt.webp" alt=""><span>Tartan shirt</span><b>42</b><i>€55</i></a></li>
        </ul>
        '''+top("Back to the rail")+'''
      </footer>
    </div>
  </template>

'''
cut('  <template data-variant="food">','  <script src="motion.js">',food+fash)
cut("      var cache = {};\n","      function apply(v) {",'''      var seq = 0;
      var THEME_KEYS = ["--ss-bg", "--ss-ink", "--ss-muted", "--ss-font", "--ss-card", "--ss-digit", "--ss-digit-font",
        "--ss-digit-style", "--ss-digit-weight", "--ss-btn-fg", "--ss-panel"];

''')
cut("        if (window.ss) window.ss.destroy();","        THEME_KEYS.forEach",'''        if (window.ss) { window.ss.destroy(); window.ss = null; }
        var my = ++seq;
        var next = v.id === "original" ? original.cloneNode(true)
          : document.querySelector('template[data-variant="' + v.id + '"]').content.firstElementChild.cloneNode(true);
        next.querySelector("[data-top]").addEventListener("click", function (e) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        });
        document.querySelector("[data-motion]").replaceWith(next);
''')
s=s.replace('''        window.scrollTo(0, 0);
        window.ss = ScatterStats.mount(next);''','''        window.scrollTo(0, 0);
        // the first screen fades in once its photo is ready, never as an empty box
        var hero = next.querySelector("header img"), late = new Promise(function (r) { setTimeout(r, 1500); });
        next.style.opacity = 0;
        Promise.race([hero.decode().catch(function () {}), late]).then(function () { if (my === seq) next.style.opacity = ""; });
        window.ss = ScatterStats.mount(next);''')
s=s.replace("swap the markup for the chosen concept, paint its textures, re-mount","swap the markup for the chosen concept, re-mount")
open(p,"w").write(s)

p="/Users/chandra/StockMotion/motions/scatter-stats/variants.js"; s=open(p).read()
i=s.index("(function (global)"); j=s.index('  "use strict";')
s='''/*
 * Scatter Stats — concept variants.
 * Same scatter maths, same odometer spring, same lighten trick. Each variant swaps, by role:
 *   the statement        studio manifesto        → an order printing on a receipt    → the life of a coat on its care label
 *   the photos in digits team photos             → seared crust, fries, sesame bun   → houndstooth, darned denim, tartan
 *   the stats            awards / clients / work → the order being called            → the size of the garment beside it
 * The photos inside the digits (assets/in-*.webp) are clamped to the card colour per channel, so with lighten the
 * card stays perfectly flat outside the digits (max(card, photo) = card).
 *
 * window.ScatterStatsVariants = [{ id, label, concept, business, theme, nav, vsBg }]; markup is in index.html.
 */
'''+s[i:j]+'  "use strict";\n\n'+s[s.index("  global.ScatterStatsVariants"):]
import re
s=re.sub(r',\n      card: "[^"]+",\n      textures: \[[^\n]+\]','',s)
s=s.replace("The words print into a receipt; a pickup board calls order numbers","The words print into a receipt; a pickup board calls the number and shows the order")
s=s.replace("The words weave into a care label; a size tag changes per garment","The words weave into a care label; the size on the tag rolls with the garment beside it")
open(p,"w").write(s)
