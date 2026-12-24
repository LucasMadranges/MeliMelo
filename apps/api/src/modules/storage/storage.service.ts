import {
    CreateBucketCommand,
    DeleteObjectCommand,
    GetObjectCommand,
    HeadBucketCommand,
    NoSuchKey,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'

// Fichiers gardés dans RustFS, ou tout autre stockage compatible S3
@Injectable()
export class StorageService implements OnModuleInit {
    private readonly logger = new Logger(StorageService.name)
    private readonly bucket = process.env.S3_BUCKET ?? 'melimelo'
    private readonly client = new S3Client({
        endpoint: process.env.S3_ENDPOINT,
        region: 'us-east-1',
        forcePathStyle: true,
        maxAttempts: 2,
        requestHandler: { connectionTimeout: 2000, requestTimeout: 10_000 },
        credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY ?? '',
            secretAccessKey: process.env.S3_SECRET_KEY ?? '',
        },
    })

    // Sans stockage, le reste de l'app doit continuer à marcher
    async onModuleInit(): Promise<void> {
        const bucket = { Bucket: this.bucket }

        try {
            await this.client
                .send(new HeadBucketCommand(bucket))
                .catch(() => this.client.send(new CreateBucketCommand(bucket)))
        } catch (error) {
            this.logger.error(`Stockage des photos indisponible : ${error}`)
        }
    }

    async save(key: string, data: Buffer, type: string): Promise<void> {
        await this.client.send(
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: data,
                ContentType: type,
            })
        )
    }

    async get(key: string): Promise<Uint8Array | null> {
        try {
            const { Body } = await this.client.send(
                new GetObjectCommand({ Bucket: this.bucket, Key: key })
            )

            return (await Body?.transformToByteArray()) ?? null
        } catch (error) {
            if (error instanceof NoSuchKey) return null

            throw error
        }
    }

    async remove(key: string): Promise<void> {
        await this.client.send(
            new DeleteObjectCommand({ Bucket: this.bucket, Key: key })
        )
    }
}
