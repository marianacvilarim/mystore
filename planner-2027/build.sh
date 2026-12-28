#!/bin/sh
# writes index.html with a script tag for every module that exists
cd "$(dirname "$0")"
{ cat head.part
for f in core motion home today vision signature wallpaper goals manifest plan glow me extras closing cinema; do [ -f js/$f.js ] && echo "<script src=\"js/$f.js\"></script>"; done
echo '<script>P.start();</script>'; echo '</body>'; echo '</html>'; } > index.html
