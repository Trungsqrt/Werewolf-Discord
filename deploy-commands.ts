import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { data as startGameCommand } from './src/discord/commands/startGame';

const token = process.env.DISCORD_TOKEN!;
const clientId = process.env.DISCORD_CLIENT_ID!;

const commands = [
    startGameCommand.toJSON()
];

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
    try {
        console.log(`Bắt đầu đăng ký ${commands.length} lệnh (Slash Commands)...`);
        await rest.put(
            Routes.applicationCommands(clientId),
            { body: commands },
        );
        console.log('✅ Đăng ký lệnh thành công!');
    } catch (error) {
        console.error('❌ Lỗi khi đăng ký lệnh:', error);
    }
})();