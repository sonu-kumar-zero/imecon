// A curated emoji palette for the sticker panel. Any other emoji can be typed or pasted.
export const EMOJI_GROUPS: { name: string; chars: string }[] = [
  { name: 'Smileys', chars: '😀 😄 😁 😆 😊 😍 🥰 😘 😎 🤩 🥳 😜 🤪 😇 🤗 😴 😂 🥹 😮 😢' },
  { name: 'Love', chars: '❤️ 🧡 💛 💚 💙 💜 🩷 💖 💕 💞 💌 💝 ✨ ⭐ 🌟 💫 🔥 🎉 🎊 🎈' },
  { name: 'Animals', chars: '🐶 🐱 🐰 🐻 🐼 🐨 🦁 🐯 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦄 🐝 🦋 🐢 🐠' },
  { name: 'Nature', chars: '🌸 🌼 🌻 🌷 🌹 🌺 🍀 🌿 🌳 🌴 🌈 ☀️ 🌙 ⛅ ❄️ 🌊 🍁 🍄 🌵 🌎' },
  { name: 'Food', chars: '🍎 🍓 🍒 🍉 🍌 🍕 🍔 🍟 🌭 🍿 🍩 🍪 🎂 🧁 🍦 🍭 🍫 🥞 🍰 🧃' },
  { name: 'Fun', chars: '⚽ 🏀 🎨 🎵 🎸 🎮 🧸 🪁 🎠 🎡 🚀 ✈️ 🚗 🚲 ⛵ 🏖️ 🏰 🎁 📷 🎓' }
].map((g) => g)

export const emojiList = (chars: string): string[] => chars.split(' ').filter(Boolean)
