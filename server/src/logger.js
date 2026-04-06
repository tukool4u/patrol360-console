import winston from 'winston';

const { combine, timestamp, errors, json } = winston.format;

const getLogger = (name, meta = {}, filename = 'server.log') => {
    const level = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

    if (!winston.loggers.has(name)) {
        const transports = [];

        if (process.env.NODE_ENV !== 'test') {
            try {
                transports.push(
                    new winston.transports.File({ dirname: '/var/log/p360', filename })
                );
            } catch {
                // log directory may not exist in dev; continue without file transport
            }

            transports.push(new winston.transports.Console({ level: 'warn' }));
        }

        if (transports.length === 0) {
            // In test mode or when all transports failed, use a silent transport
            transports.push(new winston.transports.Console({ silent: true }));
        }

        winston.loggers.add(name, {
            level,
            format: combine(timestamp(), errors({ stack: true }), json()),
            defaultMeta: { ...meta },
            transports
        });
    }

    return winston.loggers.get(name);
};

export { getLogger };
