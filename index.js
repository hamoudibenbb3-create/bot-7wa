const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionsBitField,
  Events,
} = require("discord.js");

const TOKEN = "YOUR_BOT_TOKEN";
const CLIENT_ID = "YOUR_CLIENT_ID";

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

const commands = [
  new SlashCommandBuilder()
    .setName("pen")
    .setDescription("إرسال لوحة التحكم الإدارية (3 أزرار)")
    .toJSON(),
];

client.once(Events.ClientReady, async (c) => {
  const rest = new REST({ version: "10" }).setToken(TOKEN);
  try {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log(`Logged in as ${c.user.tag} & registered /pen`);
  } catch (err) {
    console.error(err);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isChatInputCommand() && interaction.commandName === "pen") {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return interaction.reply({ content: "❌ هذا الأمر للأدمن فقط.", ephemeral: true });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("btn_ban_all")
        .setLabel("BAN ALL")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId("btn_remove_channel")
        .setLabel("REMOVE CHANEL")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("btn_add_channel")
        .setLabel("ADD CHANEL")
        .setStyle(ButtonStyle.Success)
    );

    return interaction.reply({
      content: "**⚙️ لوحة التحكم**",
      components: [row],
    });
  }

  if (interaction.isButton()) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return interaction.reply({ content: "❌ لا تملك صلاحية الأدمن.", ephemeral: true });
    }

    if (interaction.customId === "btn_ban_all") {
      await interaction.deferReply({ ephemeral: true });

      const botMember = interaction.guild.members.me;
      const members = await interaction.guild.members.fetch();

      let bannedCount = 0;
      for (const [, member] of members) {
        if (
          member.id !== interaction.guild.ownerId &&
          member.id !== client.user.id &&
          member.roles.highest.position < botMember.roles.highest.position &&
          member.bannable
        ) {
          try {
            await member.ban({ reason: `BAN ALL by ${interaction.user.tag}` });
            bannedCount++;
          } catch (_) {}
        }
      }

      return interaction.editReply(`🔨 تم حظر **${bannedCount}** عضو أقل رتبة من البوت.`);
    }

    if (interaction.customId === "btn_remove_channel") {
      await interaction.deferReply({ ephemeral: true });

      const channels = await interaction.guild.channels.fetch();
      let deletedCount = 0;

      for (const [, channel] of channels) {
        if (channel) {
          try {
            await channel.delete();
            deletedCount++;
          } catch (_) {}
        }
      }

      return interaction.editReply(`🗑️ تم حذف **${deletedCount}** روم من السيرفر.`);
    }

    if (interaction.customId === "btn_add_channel") {
      const modal = new ModalBuilder()
        .setCustomId("modal_add_channels")
        .setTitle("إنشاء عدة رومات بنفس الاسم");

      const nameInput = new TextInputBuilder()
        .setCustomId("channel_name")
        .setLabel("اسم الرومات")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const countInput = new TextInputBuilder()
        .setCustomId("channel_count")
        .setLabel("عدد الرومات (مثال: 5)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(nameInput),
        new ActionRowBuilder().addComponents(countInput)
      );

      return interaction.showModal(modal);
    }
  }

  if (interaction.isModalSubmit() && interaction.customId === "modal_add_channels") {
    await interaction.deferReply({ ephemeral: true });

    const name = interaction.fields.getTextInputValue("channel_name").trim();
    const count = parseInt(interaction.fields.getTextInputValue("channel_count").trim(), 10);

    if (!name || isNaN(count) || count < 1 || count > 100) {
      return interaction.editReply("⚠️ أدخل اسماً صحيحاً وعدداً بين 1 و 100.");
    }

    let createdCount = 0;
    for (let i = 0; i < count; i++) {
      try {
        await interaction.guild.channels.create({
          name,
          type: ChannelType.GuildText,
        });
        createdCount++;
      } catch (_) {}
    }

    return interaction.editReply(`➕ تم إنشاء **${createdCount}** روم باسم **${name}**.`);
  }
});

client.login(TOKEN);
