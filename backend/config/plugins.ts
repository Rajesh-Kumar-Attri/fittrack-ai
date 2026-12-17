import type { Core } from '@strapi/strapi';

const allowedMediaTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => {
  const cloudinaryName = env('CLOUDINARY_NAME', '');
  const cloudinaryKey = env('CLOUDINARY_KEY', '');
  const cloudinarySecret = env('CLOUDINARY_SECRET', '');
  const useCloudinary = Boolean(cloudinaryName && cloudinaryKey && cloudinarySecret);

  const isProduction = process.env.NODE_ENV === 'production';

  return {
    'users-permissions': {
      config: {
        jwtManagement: 'refresh',
        sessions: {
          httpOnly: true,
          cookie: {
            sameSite: isProduction ? 'none' : 'lax',
            secure: isProduction,
          },
        },
      },
    },
    upload: {
      config: {
        ...(useCloudinary
          ? {
              provider: 'cloudinary',
              providerOptions: {
                cloud_name: cloudinaryName,
                api_key: cloudinaryKey,
                api_secret: cloudinarySecret,
              },
              actionOptions: {
                upload: {
                  folder: env('CLOUDINARY_FOLDER', 'fittrack-ai'),
                },
                uploadStream: {
                  folder: env('CLOUDINARY_FOLDER', 'fittrack-ai'),
                },
                delete: {},
              },
            }
          : {}),
        sizeLimit: 5 * 1024 * 1024, // 5MB
        security: {
          allowedTypes: allowedMediaTypes,
          deniedTypes,
        },
      },
    },
  };
};

export default config;
