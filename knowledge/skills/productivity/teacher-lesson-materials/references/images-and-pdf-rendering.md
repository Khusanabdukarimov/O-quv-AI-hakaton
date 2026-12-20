# Images, maps and PDF rendering for lesson materials

## Free images (Wikimedia Commons API)

- Search: `commons.wikimedia.org/w/api.php?action=query&generator=search
  &gsrsearch=<q>&gsrnamespace=6&prop=imageinfo&iiprop=url|extmetadata|size|mime
  &iiurlwidth=900` with a descriptive User-Agent. Use `iiurlwidth` thumbnails
  (~900 px) for decks; originals are huge.
- The API answers HTTP 429 when queried in bursts: sleep 5-6 s between
  requests and retry after ~15 s. Keep candidates in a JSON file in scratch.
- Record title, license (`LicenseShortName`) and page URL per image; print a
  credit line on the slide or page (CC BY / CC BY-SA require attribution;
  public domain and CC0 do not, but credit anyway).
- Good sources by type: portraits/miniatures (public domain), monuments and
  buildings (CC BY-SA photos), coins (CC0 museum shots). Do not use a
  portrait of someone as the person when no authentic likeness exists; use a
  related image and caption it honestly.
- Use short 1-3 word queries ("Ajina Tepa", "Altai shaman", "Balbal");
  long descriptive queries often return nothing. Skip results that are
  modern political symbols or gestures for a historical topic.
- Before captioning, read `extmetadata` `Artist` and `ImageDescription` for
  each chosen file (one API call per title, 3 s apart). It reveals what the
  title hides: a modern metro mosaic, a film still, a 19th-century painting by
  a foreign artist, a titulyarnik portrait that is not a likeness. Caption
  with the real author/year; skip film stills, Christmas-tree photos and
  reenactor shots; prefer period miniatures/engravings and public-domain
  paintings. SVG maps come back as PNG thumbnails: fine to use.
- Search hits named after a landmark or person are often something else (a
  small gatehouse filed under a famous mosque, an unknown sitter filed under a
  shah, a 1:8 panorama strip, a school-wall display). Download 2-3 candidates
  per unit, look at all on the contact sheet and drop any that do not match
  or have an extreme aspect ratio; say so when a unit ends up without a picture.
- Check each downloaded file on a labeled contact sheet before use; a
  filename can be a landscape photo of the site rather than the artefact.
  Fix an own-drawn graphic's label overlaps, then view it again.

## Own map (when none fits)

- Country polygons: Natural Earth 110m GeoJSON
  (`raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/
  ne_110m_admin_0_countries.geojson`), projected by simple lon/lat scaling,
  drawn with Pillow (needs Pillow + numpy; the documents env may lack numpy,
  use a venv with `pip install pillow numpy` and run it with PYTHONPATH and
  VIRTUAL_ENV unset, or the venv's PIL import can fail).
- The 110m dataset leaves grey lake/sea artefacts: repaint that exact grey to
  the sea colour in a final numpy pass, and draw Caspian/Aral polygons by hand.
- Number the stops, mark wins/defeats with colour, put the legend inside the
  image with margins computed from the font scale, state the source and that
  borders are schematic.

## PPTX to PDF without LibreOffice

- Check `command -v soffice`; if absent, Keynote scripting is unreliable
  headless (open can return missing value) and screen capture may be
  unavailable. Do not loop on it.
- Fallback: read the PPTX with python-pptx and redraw each slide with
  reportlab (title bar, bullets auto-sized, tables, pictures via ImageReader),
  or build the PDF directly from data. Speaker notes are not carried over:
  tell the user.
- On macOS `sed -i` needs a suffix argument and `timeout` is missing; use the
  patch tool for edits and no `timeout` wrapper.

## Visual QA loop

`pdf_page_image.py --dpi 50-90` for all pages, tile into 2x4 or 4x6 sheets
with Pillow, ask vision for overlap/cut-off/distortion per slide, fix, repeat.
Check the first render for stray elements (a rule touching a subtitle, a
footer colliding with credits) and reduce the credits line to <= 2 lines.
