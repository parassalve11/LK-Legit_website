// The ByteFX partner (IB) links for Trade with LK.
//
// BROKER_REFERRAL_LINK carries the IB tracking code, so every "register" /
// "activate your trading terminal" call to action on the site must use it —
// the plain /register URL credits nobody. Admin → Sections → ByteFx
// Partnership can override it ("Swipe Registration Link"); these are the
// fallbacks used when the database is empty or unreachable.
export const BROKER_REFERRAL_LINK = "https://my.bytefx.com/client/register/tksg";
export const BROKER_LOGIN_LINK = "https://my.bytefx.com/login";

// The two Telegram destinations LK publishes in every video description:
// the free broadcast channel, and the bot that handles VIP group / LK Sniper
// indicator access.
export const TELEGRAM_CHANNEL_LINK = "https://t.me/traderskattaa";
export const TELEGRAM_VIP_BOT_LINK = "https://t.me/Twlk_Bot";

export const INSTAGRAM_LINK = "https://www.instagram.com/tradewith_lk/";
