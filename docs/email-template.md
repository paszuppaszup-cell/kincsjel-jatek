# KINCSJEL — branded auth e-mail templates (#98)

Supabase sends the sign-up confirmation / magic-link / recovery e-mails from a
template configured in the **dashboard** (Authentication → Emails), not from
this repo. Paste the Hungarian, brand-styled markup below into the matching
template fields to replace the default English messages.

> These are dashboard settings — they can't be committed as code. Apply them
> once in the Supabase project (`loqrbxiesihtedmzixvd`).

## Confirm sign-up

**Subject:** Erősítsd meg a KINCSJEL fiókod

```html
<div style="font-family:Georgia,serif;background:#0A0E16;color:#EDE6D3;padding:32px;border-radius:12px;max-width:480px;margin:auto;">
  <div style="text-align:center;color:#E8A23C;font-size:22px;letter-spacing:2px;margin-bottom:16px;">KINCSJEL — ÉJJELI JEL</div>
  <h1 style="color:#EDE6D3;font-size:24px;">Üdv a kalandozók között!</h1>
  <p style="color:#D9D2BE;line-height:1.6;">Már csak egy lépés, és indulhat a keresés. Erősítsd meg az e-mail címed, hogy felkerülhess a ranglistára és hozzászólhass a pályákhoz.</p>
  <p style="text-align:center;margin:28px 0;">
    <a href="{{ .ConfirmationURL }}" style="background:#E8A23C;color:#0A0E16;padding:12px 28px;border-radius:4px;text-decoration:none;font-weight:bold;">Megerősítem a fiókom</a>
  </p>
  <p style="color:#8993A6;font-size:12px;">Ha nem te regisztráltál, hagyd figyelmen kívül ezt a levelet.</p>
</div>
```

## Magic link (belépés linkkel)

**Subject:** A belépési linked a KINCSJEL-hez

```html
<div style="font-family:Georgia,serif;background:#0A0E16;color:#EDE6D3;padding:32px;border-radius:12px;max-width:480px;margin:auto;">
  <div style="text-align:center;color:#E8A23C;font-size:22px;letter-spacing:2px;margin-bottom:16px;">KINCSJEL — ÉJJELI JEL</div>
  <h1 style="font-size:24px;">A jel készen áll</h1>
  <p style="color:#D9D2BE;line-height:1.6;">Koppints a gombra a belépéshez. A link rövid ideig érvényes.</p>
  <p style="text-align:center;margin:28px 0;">
    <a href="{{ .ConfirmationURL }}" style="background:#E8A23C;color:#0A0E16;padding:12px 28px;border-radius:4px;text-decoration:none;font-weight:bold;">Belépek</a>
  </p>
</div>
```

## Reset password (jelszó helyreállítás)

**Subject:** Jelszó helyreállítása — KINCSJEL

```html
<div style="font-family:Georgia,serif;background:#0A0E16;color:#EDE6D3;padding:32px;border-radius:12px;max-width:480px;margin:auto;">
  <div style="text-align:center;color:#E8A23C;font-size:22px;letter-spacing:2px;margin-bottom:16px;">KINCSJEL — ÉJJELI JEL</div>
  <h1 style="font-size:24px;">Új jelszó</h1>
  <p style="color:#D9D2BE;line-height:1.6;">Kattints a gombra egy új jelszó beállításához. Ha nem te kérted, nyugodtan hagyd figyelmen kívül.</p>
  <p style="text-align:center;margin:28px 0;">
    <a href="{{ .ConfirmationURL }}" style="background:#E8A23C;color:#0A0E16;padding:12px 28px;border-radius:4px;text-decoration:none;font-weight:bold;">Új jelszó beállítása</a>
  </p>
</div>
```
