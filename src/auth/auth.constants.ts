import { config } from 'dotenv';
config();

export const authConstants = {
    secret: process.env.JWT_SECRET,
};