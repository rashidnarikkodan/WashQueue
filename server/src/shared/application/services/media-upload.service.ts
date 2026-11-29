import { IMediaStorage, UploadedFile } from "@/shared/application/interfaces/media.interface"
import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"

import { MulterFileMap } from "../types/media-upload.types"

export class MediaUploadService {
  constructor(private readonly mediaStorage: IMediaStorage) {}

  async uploadFile(file: Express.Multer.File, folder?: string): Promise<UploadedFile> {
    try {
      const uploaded = await this.mediaStorage.upload(file.buffer, file.originalname, folder)
      if (!uploaded || !uploaded.url) {
        throw new AppError(
          `Failed to process upload for file ${file.originalname}`,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        )
      }
      return uploaded
    } catch (err: unknown) {
      if (err instanceof AppError) {
        throw err
      }
      const message = err instanceof Error ? err.message : "File upload failed"
      throw new AppError(`File upload error: ${message}`, HTTP_STATUS.INTERNAL_SERVER_ERROR)
    }
  }

  async uploadFileByFieldname(
    files: MulterFileMap | undefined,
    fieldname: string,
    folder?: string
  ): Promise<string | undefined> {
    const file = files?.[fieldname]?.[0]
    if (!file) {
      return undefined
    }
    const uploaded = await this.uploadFile(file, folder)
    return uploaded.url
  }

  async uploadMultipleFiles(
    files: Express.Multer.File[] | undefined,
    folder?: string
  ): Promise<{ url: string; publicId: string }[]> {
    if (!files || files.length === 0) {
      return []
    }

    const uploads = await Promise.all(files.map((file) => this.uploadFile(file, folder)))
    return uploads.map((u, idx) => ({
      url: u.url,
      publicId: u.publicId ?? `img-${Date.now()}-${idx}`,
    }))
  }
}
