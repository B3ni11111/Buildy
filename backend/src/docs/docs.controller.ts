import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { DocsService, MAX_UPLOAD_BYTES, type UploadedFileData } from './docs.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth-user.type.js';

class UploadDocDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  /** Multipart fields are strings: "true" = for building management only. */
  @IsOptional()
  @IsString()
  committeeOnly?: string;
}

class RenameDocDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsBoolean()
  committeeOnly?: boolean;
}

class StartUploadDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @IsString()
  @MaxLength(120)
  mimeType!: string;

  @IsInt()
  @Min(1)
  sizeBytes!: number;
}

class FinishUploadDto {
  @IsString()
  @MaxLength(400)
  key!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsBoolean()
  committeeOnly?: boolean;
}

const uploadInterceptor = FileInterceptor('file', {
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  // Multer defaults to latin1 for file names, which garbles Hebrew/Arabic names.
  defParamCharset: 'utf8',
} as Parameters<typeof FileInterceptor>[1]);

@Controller('buildings/:buildingId/docs')
export class DocsController {
  constructor(private readonly docsService: DocsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Param('buildingId', ParseUUIDPipe) buildingId: string) {
    return this.docsService.list(user.cognitoSub, buildingId);
  }

  @Post()
  @UseInterceptors(uploadInterceptor)
  upload(
    @CurrentUser() user: AuthUser,
    @Param('buildingId', ParseUUIDPipe) buildingId: string,
    @UploadedFile() file: UploadedFileData | undefined,
    @Body() dto: UploadDocDto,
  ) {
    return this.docsService.upload(user.cognitoSub, buildingId, file, dto.title, dto.committeeOnly === 'true');
  }

  @Post('direct')
  startDirect(@CurrentUser() user: AuthUser, @Param('buildingId', ParseUUIDPipe) buildingId: string, @Body() dto: StartUploadDto) {
    return this.docsService.startDirectUpload(user.cognitoSub, buildingId, dto);
  }

  @Post('direct/done')
  finishDirect(@CurrentUser() user: AuthUser, @Param('buildingId', ParseUUIDPipe) buildingId: string, @Body() dto: FinishUploadDto) {
    return this.docsService.finishDirectUpload(user.cognitoSub, buildingId, dto);
  }
}

@Controller('docs')
export class DocDetailController {
  constructor(private readonly docsService: DocsService) {}

  @Get(':id/file')
  download(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.docsService.file(user.cognitoSub, id);
  }

  @Patch(':id')
  rename(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RenameDocDto) {
    return this.docsService.rename(user.cognitoSub, id, dto.title, dto.committeeOnly);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.docsService.remove(user.cognitoSub, id);
  }
}
