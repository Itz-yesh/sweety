# Sweety

A static website. Run the development server from the repository root with Python 3.9 or newer.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:3000/ and refresh after editing public/index.html.
Run `python3 smoke.py` in a second terminal to verify the served page.
Only put files intended for visitors in public/. No build or package installation is needed.
