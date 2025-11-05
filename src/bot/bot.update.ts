import { Update, Start, Hears, Action, Ctx, On } from 'nestjs-telegraf';
import { Context, Markup } from 'telegraf';
import { ConfigService } from '@nestjs/config';
import { ProductsService } from './products.service';
import * as fs from 'fs';

interface MySession {
  cart: any[];
  waitingForPhone?: boolean;
  waitingForLocation?: boolean;
  phone?: string;
  location?: { lat: number; lon: number };
}

type MyContext = Context & { session: MySession };

@Update()
export class BotUpdate {
  private adminId: number;

  constructor(
    private productsService: ProductsService,
    private configService: ConfigService,
  ) {
    this.adminId = Number(this.configService.get('ADMIN_ID'));
  }

  private mainMenu(ctx?: MyContext) {
    const isAdmin = ctx?.from?.id === this.adminId;
    const baseMenu = [
      ['🥤 Ichimliklar', '🍔 Yeguliklar'],
      ['🍰 Shirinliklar', '🧺 Savatchani ko‘rish'],
    ];
    if (isAdmin) baseMenu.push(['👥 Foydalanuvchilar']);
    return Markup.keyboard(baseMenu).resize();
  }

  // 🚀 Start
  @Start()
  async start(@Ctx() ctx: MyContext) {
    ctx.session = { cart: [], waitingForPhone: true };

    await ctx.reply(
      `Salom, ${ctx.from?.first_name || 'Foydalanuvchi'}! 😊\nFastFood xizmatiga xush kelibsiz!\n\n📱 Iltimos, telefon raqamingizni yuboring:`,
      Markup.keyboard([
        [Markup.button.contactRequest('📞 Raqamni yuborish')],
      ]).resize(),
    );
  }

  // ☎️ Telefon raqami
  @On('contact')
  async onContact(@Ctx() ctx: MyContext) {
    const contact = (ctx.message as any)?.contact;
    if (!contact?.phone_number) return;

    ctx.session.phone = contact.phone_number;
    ctx.session.waitingForPhone = false;
    ctx.session.waitingForLocation = true;

    await ctx.reply(
      '📍 Endi joylashuvingizni yuboring:',
      Markup.keyboard([
        [Markup.button.locationRequest('📍 Geolokatsiyani yuborish')],
      ]).resize(),
    );
  }

  // 📍 Geolokatsiya
  @On('location')
  async onLocation(@Ctx() ctx: MyContext) {
    const loc = (ctx.message as any)?.location;
    if (!loc) return;

    ctx.session.location = { lat: loc.latitude, lon: loc.longitude };
    ctx.session.waitingForLocation = false;

    const user = {
      id: ctx.from?.id || 0,
      name: ctx.from?.first_name || 'Noma’lum',
      username: ctx.from?.username || '—',
      phone: ctx.session.phone || '—',
      location: ctx.session.location,
      date: new Date().toLocaleString('uz-UZ'),
    };

    // Faylni o‘qish
    let users: any[] = [];
    try {
      if (fs.existsSync('users.json')) {
        const data = fs.readFileSync('users.json', 'utf8');
        users = data.trim() ? JSON.parse(data) : [];
      }
    } catch {
      users = [];
    }

    // Yangi foydalanuvchini qo‘shish
    if (!users.find((u) => u.id === user.id)) {
      users.push(user);
      fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
    }

    await ctx.reply('✅ Rahmat! Maʼlumotlaringiz saqlandi.');
    await ctx.reply('Tanlang:', this.mainMenu(ctx));

    // Adminni xabardor qilish
    if (this.adminId && ctx.from?.id !== this.adminId) {
      await ctx.telegram.sendMessage(
        this.adminId,
        `🆕 *Yangi foydalanuvchi:*\n👤 ${user.name}\n📞 ${user.phone}\n📍 ${user.location.lat}, ${user.location.lon}\n🆔 ${user.id}\n🔗 @${
          user.username
        }`,
        { parse_mode: 'Markdown' },
      );
    }
  }

  // 🍔, 🥤, 🍰 bo‘limlari
  @Hears('🥤 Ichimliklar')
  async showDrinks(@Ctx() ctx: MyContext) {
    const items = this.productsService.findByCategory('drinks');
    await this.sendProductsList(ctx, items);
  }

  @Hears('🍔 Yeguliklar')
  async showFoods(@Ctx() ctx: MyContext) {
    const items = this.productsService.findByCategory('foods');
    await this.sendProductsList(ctx, items);
  }

  @Hears('🍰 Shirinliklar')
  async showSweets(@Ctx() ctx: MyContext) {
    const items = this.productsService.findByCategory('sweets');
    if (!items || items.length === 0) {
      await ctx.reply('Hozircha shirinliklar mavjud emas 😔');
      return;
    }
    await this.sendProductsList(ctx, items);
  }

  private async sendProductsList(ctx: MyContext, items: any[]) {
    if (!items || items.length === 0) {
      await ctx.reply('Bu bo‘limda mahsulotlar topilmadi 😔');
      return;
    }

    for (const it of items) {
      const caption = `*${it.name}*\n💰 ${it.price} so'm\n📋 ${it.desc}`;
      const buttons = Markup.inlineKeyboard([
        Markup.button.callback('🛒 Savatchaga qo‘shish', `add_${it.id}`),
      ]);

      try {
        await ctx.replyWithPhoto(it.img, {
          caption,
          parse_mode: 'Markdown',
          reply_markup: buttons.reply_markup,
        });
      } catch {
        await ctx.reply(caption, {
          parse_mode: 'Markdown',
          reply_markup: buttons.reply_markup,
        });
      }
    }
  }

  // 🛒 Savatcha
  @Action(/add_.+/)
  async onAddToCart(@Ctx() ctx: MyContext) {
    if (!ctx.session.cart) ctx.session.cart = [];

    const cb = ctx.callbackQuery;
    if (!cb || !('data' in cb)) return;
    const id = cb.data.replace('add_', '');

    const product = this.productsService.findById(id);
    if (!product) {
      await ctx.answerCbQuery('Mahsulot topilmadi ❌');
      return;
    }

    ctx.session.cart.push(product);
    await ctx.answerCbQuery(`${product.name} savatchaga qo‘shildi ✅`);
  }

  // 🧺 Savatchani ko‘rish
  @Hears('🧺 Savatchani ko‘rish')
  async showCart(@Ctx() ctx: MyContext) {
    const cart = ctx.session.cart ?? [];
    if (cart.length === 0) {
      await ctx.reply('Savatchangiz bo‘sh 🛒');
      return;
    }

    let text = '🧺 Sizning savatchangiz:\n\n';
    let total = 0;
    for (const item of cart) {
      text += `• ${item.name} — ${item.price} so'm\n`;
      total += item.price;
    }
    text += `\n💰 Jami: ${total} so'm`;

    const buttons = Markup.inlineKeyboard([
      Markup.button.callback('✅ Buyurtmani tasdiqlash', 'confirm_order'),
      Markup.button.callback('🗑 Tozalash', 'clear_cart'),
    ]);

    await ctx.reply(text, { reply_markup: buttons.reply_markup });
  }

  // ✅ Buyurtmani tasdiqlash
  @Action('confirm_order')
  async confirmOrder(@Ctx() ctx: MyContext) {
    const cart = ctx.session.cart ?? [];
    if (cart.length === 0) {
      await ctx.answerCbQuery('Savatcha bo‘sh 🛒');
      return;
    }

    const total = cart.reduce((sum, i) => sum + i.price, 0);
    await ctx.reply(
      `✅ Buyurtmangiz qabul qilindi!\nMahsulotlar soni: ${cart.length}\n💰 Jami: ${total} so'm\nOperator tez orada siz bilan bog‘lanadi.`,
    );
    ctx.session.cart = [];
  }

  // 🗑 Savatchani tozalash
  @Action('clear_cart')
  async clearCart(@Ctx() ctx: MyContext) {
    ctx.session.cart = [];
    await ctx.answerCbQuery('Savatcha tozalandi 🗑');
    await ctx.reply('Savatcha tozalandi ✅', this.mainMenu(ctx));
  }

  // 👥 Foydalanuvchilar ro‘yxati
  @Hears('👥 Foydalanuvchilar')
  async showUsers(@Ctx() ctx: MyContext) {
    if (ctx.from?.id !== this.adminId) return;

    const data = fs.existsSync('users.json')
      ? JSON.parse(fs.readFileSync('users.json', 'utf8'))
      : [];

    if (!data.length) {
      await ctx.reply('Hozircha foydalanuvchilar yo‘q 👤');
      return;
    }

    let text = '👥 Foydalanuvchilar:\n\n';
    for (const user of data) {
      text += `• ${user.name} — ${user.phone}\n`;
    }

    await ctx.reply(text);
  }
}
