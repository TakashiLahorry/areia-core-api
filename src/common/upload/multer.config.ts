import { diskStorage } from 'multer';
import { extname } from 'path';

export const multerConfig = {
    storage: diskStorage({
        destination: './uploads',
        filename: (_, file, cb) => {
            const uniqueName = `${Date.now()}${extname(file.originalname)}`;
            cb(null, uniqueName);
        },
    }),
    fileFilter: (_, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
            return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
    },
    limits: {
        fileSize: 2 * 1024 * 1024, // 2MB
    },
};