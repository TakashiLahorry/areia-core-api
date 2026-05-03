import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class UploadService {
    constructor() {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_NAME,
            api_key: process.env.CLOUDINARY_KEY,
            api_secret: process.env.CLOUDINARY_SECRET,
        });
    }

    async uploadImage(file: Express.Multer.File): Promise<{ url: string; publicId: string }> {
        if (!file) {
            throw new Error('Arquivo não enviado');
        }

        const result = await new Promise<any>((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: 'areia',
                    transformation: [
                        { width: 800, height: 800, crop: 'limit' },
                        { quality: 'auto' },
                        { fetch_format: 'auto' },
                    ],
                },
                (error, result) => {
                    if (error) return reject(error);
                    resolve(result);
                }
            );

            stream.end(file.buffer);
        });

        return {
            url: result.secure_url,
            publicId: result.public_id,
        };
    }

    async deleteImage(publicId: string): Promise<void> {
        if (!publicId) {
            throw new Error('publicId é obrigatório');
        }

        await cloudinary.uploader.destroy(publicId);
    }
}