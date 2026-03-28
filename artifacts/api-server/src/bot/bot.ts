import TelegramBot from "node-telegram-bot-api";
import {
  getUser,
  updateUser,
  getCurrentTaskForUser,
  addTask,
  deleteTask,
  getActiveTasks,
  getAllUsers,
  addWithdrawal,
  getWithdrawals,
  updateWithdrawal,
  getWithdrawalById,
  setPendingWithdraw,
  getPendingWithdraw,
  clearPendingWithdraw,
  setPendingTaskInput,
  clearPendingTaskInput,
  isPendingTaskInput,
} from "../db/mockDb.js";
import { logger } from "../lib/logger.js";

const ADMIN_IDS: string[] = (process.env.ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
const MIN_WITHDRAW = 10;

let bot: TelegramBot | null = null;
let BASE_URL = "";

const T = {
  bn: {
    welcome: (name: string) =>
      `🎉 স্বাগতম ${name}!\n\nটাস্ক সম্পন্ন করে কয়েন আয় করুন এবং উইথড্র করুন।\n\nনিচের মেনু ব্যবহার করুন 👇`,
    main_menu: "🏠 প্রধান মেনু",
    tasks_btn: "📋 টাস্ক",
    balance_btn: "💰 ব্যালেন্স",
    settings_btn: "⚙️ সেটিংস",
    help_btn: "💬 হেল্প",
    no_task: "😔 এখন কোনো টাস্ক নেই। পরে আবার চেষ্টা করুন।",
    task_title: "📋 *বর্তমান টাস্ক*",
    task_link: "🔗 লিংক",
    task_expire: "⏰ মেয়াদ",
    task_reward: "💰 পুরস্কার: 1 কয়েন",
    start_task_btn: "✅ টাস্ক শুরু করুন",
    skip_task_btn: "⏭️ স্কিপ করুন",
    task_skipped: "⏭️ টাস্ক স্কিপ করা হয়েছে।",
    all_done: "✅ সব টাস্ক শেষ। নতুন টাস্কের জন্য অপেক্ষা করুন।",
    balance_title: "💰 *আপনার ব্যালেন্স*",
    completed: "✅ সম্পন্ন টাস্ক",
    skipped: "⏭️ স্কিপ করা",
    withdraw_btn: "💸 উইথড্র করুন",
    history_btn: "📜 ইতিহাস",
    back_btn: "🔙 পিছনে",
    withdraw_ask_amount: (coins: number) =>
      `💸 উইথড্র করুন\n\nআপনার কয়েন: ${coins}\nসর্বনিম্ন উইথড্র: ${MIN_WITHDRAW} কয়েন\n\nকত কয়েন উইথড্র করতে চান? সংখ্যা লিখুন:`,
    withdraw_ask_whatsapp: "📱 আপনার WhatsApp নম্বর দিন (দেশ কোড সহ, যেমন: +8801XXXXXXXXX):",
    withdraw_insufficient: (coins: number) =>
      `❌ অপর্যাপ্ত কয়েন। আপনার কাছে ${coins} কয়েন আছে।\nসর্বনিম্ন ${MIN_WITHDRAW} কয়েন দরকার।`,
    withdraw_invalid_amount: "❌ সঠিক সংখ্যা দিন।",
    withdraw_invalid_phone: "❌ সঠিক WhatsApp নম্বর দিন (যেমন: +8801XXXXXXXXX):",
    withdraw_success: (amount: number, phone: string) =>
      `✅ উইথড্র অনুরোধ জমা হয়েছে!\n\n💰 পরিমাণ: ${amount} কয়েন\n📱 WhatsApp: ${phone}\n\n⏳ অনুরোধ প্রক্রিয়াধীন আছে। অনুমোদনের পরে পেমেন্ট পাবেন।`,
    no_history: "📜 কোনো উইথড্র ইতিহাস নেই।",
    history_title: "📜 *উইথড্র ইতিহাস*",
    settings_title: "⚙️ *সেটিংস*",
    lang_btn: "🌐 ভাষা পরিবর্তন",
    current_lang: "বর্তমান ভাষা: 🇧🇩 বাংলা",
    select_lang: "🌐 ভাষা নির্বাচন করুন:",
    lang_set: "✅ ভাষা পরিবর্তন হয়েছে",
    help_text:
      "💬 *হেল্প*\n\n📋 টাস্ক - নতুন টাস্ক দেখুন\n💰 ব্যালেন্স - কয়েন ও উইথড্র\n⚙️ সেটিংস - ভাষা পরিবর্তন\n\n❓ সমস্যার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।",
    task_complete: (coins: number) =>
      `🎉 টাস্ক সম্পন্ন! +1 কয়েন!\n\n💰 মোট কয়েন: ${coins}`,
    min_msg: "মিনিট বাকি",
    withdraw_cancelled: "❌ উইথড্র বাতিল হয়েছে।",
    withdraw_approved: (amount: number) => `✅ আপনার ${amount} কয়েনের উইথড্র অনুমোদন হয়েছে!`,
    withdraw_rejected: "❌ আপনার উইথড্র অনুরোধ বাতিল করা হয়েছে।",
    cancel_btn: "❌ বাতিল",
  },
  en: {
    welcome: (name: string) =>
      `🎉 Welcome ${name}!\n\nEarn coins by completing tasks and withdraw anytime.\n\nUse the menu below 👇`,
    main_menu: "🏠 Main Menu",
    tasks_btn: "📋 Tasks",
    balance_btn: "💰 Balance",
    settings_btn: "⚙️ Settings",
    help_btn: "💬 Help",
    no_task: "😔 No tasks available right now. Try again later.",
    task_title: "📋 *Current Task*",
    task_link: "🔗 Link",
    task_expire: "⏰ Expires in",
    task_reward: "💰 Reward: 1 Coin",
    start_task_btn: "✅ Start Task",
    skip_task_btn: "⏭️ Skip Task",
    task_skipped: "⏭️ Task skipped.",
    all_done: "✅ All tasks done. Wait for new tasks.",
    balance_title: "💰 *Your Balance*",
    completed: "✅ Completed Tasks",
    skipped: "⏭️ Skipped",
    withdraw_btn: "💸 Withdraw",
    history_btn: "📜 History",
    back_btn: "🔙 Back",
    withdraw_ask_amount: (coins: number) =>
      `💸 Withdraw\n\nYour coins: ${coins}\nMinimum withdrawal: ${MIN_WITHDRAW} coins\n\nHow many coins to withdraw?`,
    withdraw_ask_whatsapp: "📱 Enter your WhatsApp number (with country code, e.g. +8801XXXXXXXXX):",
    withdraw_insufficient: (coins: number) =>
      `❌ Insufficient coins. You have ${coins} coins.\nMinimum ${MIN_WITHDRAW} coins required.`,
    withdraw_invalid_amount: "❌ Please enter a valid number.",
    withdraw_invalid_phone: "❌ Invalid WhatsApp number (e.g. +8801XXXXXXXXX):",
    withdraw_success: (amount: number, phone: string) =>
      `✅ Withdrawal request submitted!\n\n💰 Amount: ${amount} coins\n📱 WhatsApp: ${phone}\n\n⏳ Request is pending. You'll receive payment after approval.`,
    no_history: "📜 No withdrawal history.",
    history_title: "📜 *Withdrawal History*",
    settings_title: "⚙️ *Settings*",
    lang_btn: "🌐 Change Language",
    current_lang: "Current language: 🇬🇧 English",
    select_lang: "🌐 Select language:",
    lang_set: "✅ Language changed",
    help_text:
      "💬 *Help*\n\n📋 Tasks - View and complete tasks\n💰 Balance - View coins & withdraw\n⚙️ Settings - Change language\n\n❓ Contact admin for support.",
    task_complete: (coins: number) =>
      `🎉 Task completed! +1 Coin!\n\n💰 Total coins: ${coins}`,
    min_msg: "min left",
    withdraw_cancelled: "❌ Withdrawal cancelled.",
    withdraw_approved: (amount: number) => `✅ Your withdrawal of ${amount} coins has been approved!`,
    withdraw_rejected: "❌ Your withdrawal request was rejected.",
    cancel_btn: "❌ Cancel",
  },
};

function t(userId: string) {
  const lang = getUser(userId).language || "bn";
  return T[lang];
}

function isAdmin(userId: string): boolean {
  return ADMIN_IDS.includes(userId);
}

function mainMenuKeyboard(userId: string) {
  const txt = t(userId);
  return {
    inline_keyboard: [
      [
        { text: txt.tasks_btn, callback_data: "menu_tasks" },
        { text: txt.balance_btn, callback_data: "menu_balance" },
      ],
      [
        { text: txt.settings_btn, callback_data: "menu_settings" },
        { text: txt.help_btn, callback_data: "menu_help" },
      ],
    ],
  };
}

function adminMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "➕ টাস্ক যোগ করুন", callback_data: "admin_addtask" },
        { text: "📋 টাস্ক তালিকা", callback_data: "admin_tasklist" },
      ],
      [
        { text: "👥 ব্যবহারকারী", callback_data: "admin_users" },
        { text: "📢 ব্রডকাস্ট", callback_data: "admin_broadcast" },
      ],
      [
        { text: "💸 উইথড্র কিউ", callback_data: "admin_withdrawqueue" },
        { text: "📊 স্ট্যাটস", callback_data: "admin_stats" },
      ],
    ],
  };
}

async function showMainMenu(chatId: number, userId: string) {
  const txt = t(userId);
  await bot!.sendMessage(chatId, txt.main_menu, {
    reply_markup: mainMenuKeyboard(userId),
  });
}

async function showAdminMenu(chatId: number) {
  await bot!.sendMessage(chatId, "🔧 *Admin Panel*\n\nফাংশন নির্বাচন করুন:", {
    parse_mode: "Markdown",
    reply_markup: adminMenuKeyboard(),
  });
}

async function showTaskMenu(chatId: number, userId: string) {
  const txt = t(userId);
  const task = getCurrentTaskForUser(userId);

  if (!task) {
    await bot!.sendMessage(chatId, txt.no_task, {
      reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_back" }]] },
    });
    return;
  }

  const timeLeft = Math.round((task.expiresAt.getTime() - Date.now()) / 60000);
  const trackingUrl = `${BASE_URL}/task?taskId=${task.id}&userId=${userId}`;

  await bot!.sendMessage(
    chatId,
    `${txt.task_title}\n\n${txt.task_link}: ${task.link}\n${txt.task_expire}: ${timeLeft} ${txt.min_msg}\n${txt.task_reward}`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [{ text: txt.start_task_btn, url: trackingUrl }],
          [{ text: txt.skip_task_btn, callback_data: `skip_${task.id}_${userId}` }],
          [{ text: txt.back_btn, callback_data: "menu_back" }],
        ],
      },
    }
  );
}

async function showBalanceMenu(chatId: number, userId: string) {
  const user = getUser(userId);
  const txt = t(userId);

  await bot!.sendMessage(
    chatId,
    `${txt.balance_title}\n\n💰 কয়েন: ${user.coins}\n${txt.completed}: ${user.completedTasks.length}\n${txt.skipped}: ${user.skippedTasks.length}`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [
            { text: txt.withdraw_btn, callback_data: "balance_withdraw" },
            { text: txt.history_btn, callback_data: "balance_history" },
          ],
          [{ text: txt.back_btn, callback_data: "menu_back" }],
        ],
      },
    }
  );
}

async function showSettingsMenu(chatId: number, userId: string) {
  const user = getUser(userId);
  const txt = t(userId);
  const langDisplay = user.language === "bn" ? "🇧🇩 বাংলা" : "🇬🇧 English";

  await bot!.sendMessage(
    chatId,
    `${txt.settings_title}\n\n🌐 ভাষা / Language: ${langDisplay}`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [{ text: txt.lang_btn, callback_data: "settings_lang" }],
          [{ text: txt.back_btn, callback_data: "menu_back" }],
        ],
      },
    }
  );
}

async function showWithdrawHistory(chatId: number, userId: string) {
  const txt = t(userId);
  const all = getWithdrawals().filter((w) => w.userId === userId);

  if (all.length === 0) {
    await bot!.sendMessage(chatId, txt.no_history, {
      reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_balance" }]] },
    });
    return;
  }

  const lines = all
    .slice(-10)
    .reverse()
    .map((w) => {
      const statusEmoji = w.status === "approved" ? "✅" : w.status === "rejected" ? "❌" : "⏳";
      return `${statusEmoji} ${w.amount} কয়েন | ${w.whatsapp} | ${w.createdAt.toLocaleDateString("bn-BD")}`;
    })
    .join("\n");

  await bot!.sendMessage(chatId, `${txt.history_title}\n\n${lines}`, {
    parse_mode: "Markdown",
    reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_balance" }]] },
  });
}

const pendingBroadcast: Record<string, boolean> = {};

export function initBot(token: string, baseUrl: string): void {
  BASE_URL = baseUrl;
  bot = new TelegramBot(token, { polling: true });

  logger.info("Telegram bot started");

  bot.onText(/\/start/, async (msg) => {
    const userId = String(msg.from?.id);
    const name = msg.from?.first_name || "ব্যবহারকারী";
    const chatId = msg.chat.id;
    getUser(userId);
    const txt = t(userId);
    await bot!.sendMessage(chatId, txt.welcome(name), {
      parse_mode: "Markdown",
      reply_markup: mainMenuKeyboard(userId),
    });
  });

  bot.onText(/\/admin/, async (msg) => {
    const userId = String(msg.from?.id);
    if (!isAdmin(userId)) return;
    await showAdminMenu(msg.chat.id);
  });

  bot.onText(/\/menu/, async (msg) => {
    const userId = String(msg.from?.id);
    await showMainMenu(msg.chat.id, userId);
  });

  bot.on("callback_query", async (query) => {
    const data = query.data || "";
    const chatId = query.message?.chat.id;
    const msgId = query.message?.message_id;
    if (!chatId) return;

    const userId = String(query.from.id);

    await bot!.answerCallbackQuery(query.id);

    if (data === "menu_back" || data === "menu_main") {
      await showMainMenu(chatId, userId);
      return;
    }
    if (data === "menu_tasks") {
      await showTaskMenu(chatId, userId);
      return;
    }
    if (data === "menu_balance") {
      await showBalanceMenu(chatId, userId);
      return;
    }
    if (data === "menu_settings") {
      await showSettingsMenu(chatId, userId);
      return;
    }
    if (data === "menu_help") {
      const txt = t(userId);
      await bot!.sendMessage(chatId, txt.help_text, {
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_back" }]] },
      });
      return;
    }

    if (data.startsWith("skip_")) {
      const parts = data.split("_");
      const taskId = parts[1];
      const targetUserId = parts[2];
      const user = getUser(targetUserId);
      const txt = t(targetUserId);

      if (!user.skippedTasks.includes(taskId)) {
        updateUser(targetUserId, { skippedTasks: [...user.skippedTasks, taskId] });
      }

      await bot!.answerCallbackQuery(query.id, { text: txt.task_skipped });

      const next = getCurrentTaskForUser(targetUserId);
      if (!next) {
        await bot!.sendMessage(chatId, txt.all_done, {
          reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_back" }]] },
        });
        return;
      }

      const timeLeft = Math.round((next.expiresAt.getTime() - Date.now()) / 60000);
      const trackingUrl = `${BASE_URL}/task?taskId=${next.id}&userId=${targetUserId}`;

      await bot!.sendMessage(
        chatId,
        `${txt.task_title}\n\n${txt.task_link}: ${next.link}\n${txt.task_expire}: ${timeLeft} ${txt.min_msg}\n${txt.task_reward}`,
        {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [{ text: txt.start_task_btn, url: trackingUrl }],
              [{ text: txt.skip_task_btn, callback_data: `skip_${next.id}_${targetUserId}` }],
              [{ text: txt.back_btn, callback_data: "menu_back" }],
            ],
          },
        }
      );
      return;
    }

    if (data === "balance_withdraw") {
      const user = getUser(userId);
      const txt = t(userId);
      if (user.coins < MIN_WITHDRAW) {
        await bot!.sendMessage(chatId, txt.withdraw_insufficient(user.coins), {
          reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_balance" }]] },
        });
        return;
      }
      setPendingWithdraw(userId, "amount");
      await bot!.sendMessage(chatId, txt.withdraw_ask_amount(user.coins), {
        reply_markup: {
          inline_keyboard: [[{ text: txt.cancel_btn, callback_data: "withdraw_cancel" }]],
        },
      });
      return;
    }

    if (data === "withdraw_cancel") {
      clearPendingWithdraw(userId);
      const txt = t(userId);
      await bot!.sendMessage(chatId, txt.withdraw_cancelled, {
        reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_balance" }]] },
      });
      return;
    }

    if (data === "balance_history") {
      await showWithdrawHistory(chatId, userId);
      return;
    }

    if (data === "settings_lang") {
      await bot!.sendMessage(chatId, "🌐 ভাষা / Language:", {
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🇧🇩 বাংলা", callback_data: "lang_bn" },
              { text: "🇬🇧 English", callback_data: "lang_en" },
            ],
            [{ text: "🔙 Back", callback_data: "menu_settings" }],
          ],
        },
      });
      return;
    }

    if (data === "lang_bn" || data === "lang_en") {
      const lang = data === "lang_bn" ? "bn" : "en";
      updateUser(userId, { language: lang });
      const txt = t(userId);
      await bot!.sendMessage(chatId, `${txt.lang_set} ${lang === "bn" ? "🇧🇩 বাংলা" : "🇬🇧 English"}`, {
        reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_settings" }]] },
      });
      return;
    }

    if (data === "admin_addtask") {
      if (!isAdmin(userId)) return;
      setPendingTaskInput(userId);
      await bot!.sendMessage(chatId, "➕ *নতুন টাস্ক যোগ করুন*\n\nটাস্কের URL পাঠান (অন্য কোনো টেক্সটের সাথে বা শুধু URL):", {
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: [[{ text: "❌ বাতিল", callback_data: "admin_cancel" }]] },
      });
      return;
    }

    if (data === "admin_tasklist") {
      if (!isAdmin(userId)) return;
      const activeTasks = getActiveTasks();
      if (activeTasks.length === 0) {
        await bot!.sendMessage(chatId, "📋 কোনো সক্রিয় টাস্ক নেই।", {
          reply_markup: { inline_keyboard: [[{ text: "🔙 পিছনে", callback_data: "admin_back" }]] },
        });
        return;
      }

      const buttons = activeTasks.map((task) => [
        {
          text: `🗑️ ${task.id} | ${task.link.substring(0, 30)}...`,
          callback_data: `admin_deltask_${task.id}`,
        },
      ]);
      buttons.push([{ text: "🔙 পিছনে", callback_data: "admin_back" }]);

      const text = activeTasks
        .map(
          (t, i) =>
            `${i + 1}. \`${t.id}\`\n🔗 ${t.link}\n⏰ ${Math.round((t.expiresAt.getTime() - Date.now()) / 60000)} মিনিট বাকি`
        )
        .join("\n\n");

      await bot!.sendMessage(chatId, `📋 *সক্রিয় টাস্ক তালিকা*\n\n${text}`, {
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: buttons },
      });
      return;
    }

    if (data.startsWith("admin_deltask_")) {
      if (!isAdmin(userId)) return;
      const taskId = data.replace("admin_deltask_", "");
      const deleted = deleteTask(taskId);
      await bot!.sendMessage(
        chatId,
        deleted ? `✅ টাস্ক \`${taskId}\` মুছে ফেলা হয়েছে।` : "❌ টাস্ক পাওয়া যায়নি।",
        {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [{ text: "📋 টাস্ক তালিকা", callback_data: "admin_tasklist" }],
              [{ text: "🔙 পিছনে", callback_data: "admin_back" }],
            ],
          },
        }
      );
      return;
    }

    if (data === "admin_users") {
      if (!isAdmin(userId)) return;
      const allUsers = getAllUsers();
      const userIds = Object.keys(allUsers);
      const totalCoins = userIds.reduce((sum, id) => sum + allUsers[id].coins, 0);
      const totalCompleted = userIds.reduce((sum, id) => sum + allUsers[id].completedTasks.length, 0);

      await bot!.sendMessage(
        chatId,
        `👥 *ব্যবহারকারী পরিসংখ্যান*\n\n👤 মোট ব্যবহারকারী: ${userIds.length}\n💰 মোট কয়েন বিতরণ: ${totalCoins}\n✅ মোট টাস্ক সম্পন্ন: ${totalCompleted}\n\nশীর্ষ ব্যবহারকারী:\n${userIds
          .sort((a, b) => allUsers[b].coins - allUsers[a].coins)
          .slice(0, 5)
          .map((id, i) => `${i + 1}. User ${id}: ${allUsers[id].coins} কয়েন`)
          .join("\n")}`,
        {
          parse_mode: "Markdown",
          reply_markup: { inline_keyboard: [[{ text: "🔙 পিছনে", callback_data: "admin_back" }]] },
        }
      );
      return;
    }

    if (data === "admin_broadcast") {
      if (!isAdmin(userId)) return;
      pendingBroadcast[userId] = true;
      await bot!.sendMessage(chatId, "📢 *ব্রডকাস্ট মেসেজ*\n\nসব ব্যবহারকারীকে পাঠানোর জন্য মেসেজ লিখুন:", {
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: [[{ text: "❌ বাতিল", callback_data: "admin_cancel" }]] },
      });
      return;
    }

    if (data === "admin_withdrawqueue") {
      if (!isAdmin(userId)) return;
      const pending = getWithdrawals("pending");

      if (pending.length === 0) {
        await bot!.sendMessage(chatId, "💸 কোনো পেন্ডিং উইথড্র নেই।", {
          reply_markup: { inline_keyboard: [[{ text: "🔙 পিছনে", callback_data: "admin_back" }]] },
        });
        return;
      }

      for (const wr of pending.slice(0, 5)) {
        await bot!.sendMessage(
          chatId,
          `💸 *উইথড্র অনুরোধ*\n\n🆔 ID: \`${wr.id}\`\n👤 User: \`${wr.userId}\`\n💰 পরিমাণ: ${wr.amount} কয়েন\n📱 WhatsApp: ${wr.whatsapp}\n📅 তারিখ: ${wr.createdAt.toLocaleDateString("bn-BD")}`,
          {
            parse_mode: "Markdown",
            reply_markup: {
              inline_keyboard: [
                [
                  { text: "✅ অনুমোদন", callback_data: `admin_approve_${wr.id}` },
                  { text: "❌ বাতিল", callback_data: `admin_reject_${wr.id}` },
                ],
              ],
            },
          }
        );
      }
      await bot!.sendMessage(chatId, `মোট পেন্ডিং: ${pending.length}`, {
        reply_markup: { inline_keyboard: [[{ text: "🔙 পিছনে", callback_data: "admin_back" }]] },
      });
      return;
    }

    if (data.startsWith("admin_approve_")) {
      if (!isAdmin(userId)) return;
      const wdId = data.replace("admin_approve_", "");
      const wr = getWithdrawalById(wdId);
      if (!wr) return;
      updateWithdrawal(wdId, "approved");

      const targetUser = getUser(wr.userId);
      updateUser(wr.userId, { coins: Math.max(0, targetUser.coins - wr.amount) });

      await bot!.sendMessage(chatId, `✅ উইথড্র \`${wdId}\` অনুমোদন করা হয়েছে।`, { parse_mode: "Markdown" });

      const targetTxt = T[getUser(wr.userId).language || "bn"];
      bot!.sendMessage(wr.userId, targetTxt.withdraw_approved(wr.amount)).catch(() => {});
      return;
    }

    if (data.startsWith("admin_reject_")) {
      if (!isAdmin(userId)) return;
      const wdId = data.replace("admin_reject_", "");
      const wr = getWithdrawalById(wdId);
      if (!wr) return;
      updateWithdrawal(wdId, "rejected");

      await bot!.sendMessage(chatId, `❌ উইথড্র \`${wdId}\` বাতিল করা হয়েছে।`, { parse_mode: "Markdown" });

      const targetTxt = T[getUser(wr.userId).language || "bn"];
      bot!.sendMessage(wr.userId, targetTxt.withdraw_rejected).catch(() => {});
      return;
    }

    if (data === "admin_stats") {
      if (!isAdmin(userId)) return;
      const allU = getAllUsers();
      const allW = getWithdrawals();
      const activeTasks = getActiveTasks();
      const pendingWd = allW.filter((w) => w.status === "pending").length;
      const approvedWd = allW.filter((w) => w.status === "approved").length;

      await bot!.sendMessage(
        chatId,
        `📊 *সিস্টেম স্ট্যাটস*\n\n👥 মোট ব্যবহারকারী: ${Object.keys(allU).length}\n📋 সক্রিয় টাস্ক: ${activeTasks.length}\n💸 পেন্ডিং উইথড্র: ${pendingWd}\n✅ অনুমোদিত উইথড্র: ${approvedWd}\n💰 মোট কয়েন: ${Object.values(allU).reduce((s, u) => s + u.coins, 0)}`,
        {
          parse_mode: "Markdown",
          reply_markup: { inline_keyboard: [[{ text: "🔙 পিছনে", callback_data: "admin_back" }]] },
        }
      );
      return;
    }

    if (data === "admin_back") {
      if (!isAdmin(userId)) return;
      await showAdminMenu(chatId);
      return;
    }

    if (data === "admin_cancel") {
      clearPendingTaskInput(userId);
      delete pendingBroadcast[userId];
      clearPendingWithdraw(userId);
      await bot!.sendMessage(chatId, "❌ বাতিল করা হয়েছে।");
      if (isAdmin(userId)) await showAdminMenu(chatId);
      else await showMainMenu(chatId, userId);
      return;
    }
  });

  bot.on("message", async (msg) => {
    const userId = String(msg.from?.id);
    const chatId = msg.chat.id;
    const text = msg.text || "";

    if (text.startsWith("/")) return;

    const txt = t(userId);

    if (getPendingWithdraw(userId)) {
      const state = getPendingWithdraw(userId)!;

      if (state.step === "amount") {
        const amount = parseInt(text.trim());
        const user = getUser(userId);

        if (isNaN(amount) || amount <= 0) {
          await bot!.sendMessage(chatId, txt.withdraw_invalid_amount, {
            reply_markup: {
              inline_keyboard: [[{ text: txt.cancel_btn, callback_data: "withdraw_cancel" }]],
            },
          });
          return;
        }
        if (amount < MIN_WITHDRAW || amount > user.coins) {
          await bot!.sendMessage(chatId, txt.withdraw_insufficient(user.coins), {
            reply_markup: {
              inline_keyboard: [[{ text: txt.cancel_btn, callback_data: "withdraw_cancel" }]],
            },
          });
          return;
        }
        setPendingWithdraw(userId, "whatsapp", amount);
        await bot!.sendMessage(chatId, txt.withdraw_ask_whatsapp, {
          reply_markup: {
            inline_keyboard: [[{ text: txt.cancel_btn, callback_data: "withdraw_cancel" }]],
          },
        });
        return;
      }

      if (state.step === "whatsapp") {
        const phone = text.trim();
        const phoneRegex = /^\+[0-9]{7,15}$/;
        if (!phoneRegex.test(phone)) {
          await bot!.sendMessage(chatId, txt.withdraw_invalid_phone, {
            reply_markup: {
              inline_keyboard: [[{ text: txt.cancel_btn, callback_data: "withdraw_cancel" }]],
            },
          });
          return;
        }
        const amount = state.amount!;
        addWithdrawal(userId, amount, phone);
        updateUser(userId, { whatsapp: phone });
        clearPendingWithdraw(userId);

        await bot!.sendMessage(chatId, txt.withdraw_success(amount, phone), {
          reply_markup: { inline_keyboard: [[{ text: txt.back_btn, callback_data: "menu_balance" }]] },
        });

        const adminMsg = `💸 *নতুন উইথড্র অনুরোধ*\n\n👤 User: \`${userId}\`\n💰 পরিমাণ: ${amount} কয়েন\n📱 WhatsApp: ${phone}`;
        for (const adminId of ADMIN_IDS) {
          bot!.sendMessage(adminId, adminMsg, { parse_mode: "Markdown" }).catch(() => {});
        }
        return;
      }
    }

    if (isAdmin(userId) && isPendingTaskInput(userId)) {
      const urlRegex = /https?:\/\/[^\s]+/g;
      const urls = text.match(urlRegex);
      if (urls && urls.length > 0) {
        const link = urls[0];
        const task = addTask(link);
        clearPendingTaskInput(userId);
        logger.info({ taskId: task.id, link }, "New task added by admin");

        await bot!.sendMessage(
          chatId,
          `✅ *নতুন টাস্ক যোগ হয়েছে!*\n\n🆔 ID: \`${task.id}\`\n🔗 লিংক: ${link}\n⏰ মেয়াদ: 12 ঘন্টা`,
          {
            parse_mode: "Markdown",
            reply_markup: {
              inline_keyboard: [
                [{ text: "➕ আরেকটি টাস্ক যোগ করুন", callback_data: "admin_addtask" }],
                [{ text: "🔙 Admin মেনু", callback_data: "admin_back" }],
              ],
            },
          }
        );
        return;
      } else {
        await bot!.sendMessage(chatId, "❌ URL পাওয়া যায়নি। আবার চেষ্টা করুন (http বা https দিয়ে শুরু):", {
          reply_markup: { inline_keyboard: [[{ text: "❌ বাতিল", callback_data: "admin_cancel" }]] },
        });
        return;
      }
    }

    if (isAdmin(userId) && pendingBroadcast[userId]) {
      delete pendingBroadcast[userId];
      const allUserIds = Object.keys(getAllUsers());
      let sent = 0;
      for (const uid of allUserIds) {
        try {
          await bot!.sendMessage(uid, `📢 *বার্তা:*\n\n${text}`, { parse_mode: "Markdown" });
          sent++;
        } catch (_) {}
      }
      await bot!.sendMessage(chatId, `✅ ব্রডকাস্ট সম্পন্ন। ${sent}/${allUserIds.length} জনকে পাঠানো হয়েছে।`, {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Admin মেনু", callback_data: "admin_back" }]] },
      });
      return;
    }

    if (isAdmin(userId) && !text.startsWith("/")) {
      const urlRegex = /https?:\/\/[^\s]+/g;
      const urls = text.match(urlRegex);
      if (urls && urls.length > 0) {
        const link = urls[0];
        const task = addTask(link);
        logger.info({ taskId: task.id, link }, "New task added by admin (shortcut)");
        await bot!.sendMessage(
          chatId,
          `✅ টাস্ক যোগ হয়েছে!\n🆔 ID: \`${task.id}\`\n🔗 ${link}`,
          { parse_mode: "Markdown" }
        );
      }
    }
  });

  bot.on("polling_error", (err) => {
    logger.error({ err: err.message }, "Bot polling error");
  });
}

export function sendTaskCompletion(userId: string, coins: number): void {
  if (!bot) return;
  const txt = T[getUser(userId).language || "bn"];
  bot
    .sendMessage(userId, txt.task_complete(coins), {
      reply_markup: { inline_keyboard: [[{ text: txt.balance_btn, callback_data: "menu_balance" }]] },
    })
    .catch((err) => {
      logger.error({ err: err.message, userId }, "Failed to send completion message");
    });
}

export { bot };
