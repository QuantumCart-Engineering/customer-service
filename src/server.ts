import app from "./app";

import { env } from "./config/env";

const server =
    app.listen(env.port);

server.on(
    "listening",
    () => {
        console.log(
            `Customer Service running on port ${env.port}`
        );
    }
);

server.on(
    "error",
    (error: NodeJS.ErrnoException) => {
        console.error(
            "Customer Service failed to start:",
            error
        );

        process.exitCode = 1;
    }
);

const shutdown = (
    signal: string
): void => {

    console.log(
        `${signal} received. Shutting down...`
    );

    server.close(() => {

        console.log(
            "Customer Service stopped."
        );

        process.exit(0);
    });
};

process.on(
    "SIGTERM",
    () => shutdown("SIGTERM")
);

process.on(
    "SIGINT",
    () => shutdown("SIGINT")
);