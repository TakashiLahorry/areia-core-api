import {
    Controller,
    Post,
    UseInterceptors,
    UploadedFile,
    Delete,
    Body,
    Param,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
    constructor(private readonly uploadService: UploadService) { }

    @Post()
    @UseInterceptors(FileInterceptor('file'))
    async upload(@UploadedFile() file: Express.Multer.File) {
        if (!file) {
            throw new Error('Arquivo não enviado');
        }

        const image = await this.uploadService.uploadImage(file);

        return { url: image.url, publicId: image.publicId };
    }

    @Delete(":id")
    async delete(@Param('id') id: string) {
        await this.uploadService.deleteImage(id);
        return { message: 'Imagem removida com sucesso' };
    }
}