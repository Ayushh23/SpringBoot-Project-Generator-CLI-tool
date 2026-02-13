#!/usr/bin/env node
import { fileURLToPath } from "url";
import { Command } from "commander";
import inquirer from "inquirer";
import axios from "axios";
import fs from "fs";
import path from "path";
import ora from "ora";
import unzipper from "unzipper";
import chalk from "chalk";



const program = new Command();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


function createFolders(basePath) {
    const folders = [
        "controller",
        "service",
        "service/impl",
        "repository",
        "domain/model",
        "dto/request",
        "dto/response",
        "exception",
        "config"
    ];

    folders.forEach(f =>
        fs.mkdirSync(path.join(basePath, f), { recursive: true })
    );
}

function copyTemplate(src, dest, values) {
    let data = fs.readFileSync(src, "utf8");

    for (const key in values) {
        data = data.replaceAll(`{{${key}}}`, values[key]);
    }

    fs.writeFileSync(dest, data);
}


program
    .name("create-springb")
    .argument("<project-name>")
    .action(async (projectName) => {
        console.log(chalk.green(`\n Let's Create Spring Boot app: ${projectName}\n`));

        const answers = await inquirer.prompt([
            {
                type: "list",
                name: "java",
                message: "So which Java version?",
                choices: ["17", "21"]
            },
            {
                type: "list",
                name: "build",
                message: "Tell me the Build tool?",
                choices: ["maven", "gradle"]
            },
            {
                type: "checkbox",
                name: "deps",
                message: " Please Select dependencies",
                choices: [
                    { name: "Spring Web", value: "web" },
                    { name: "Spring Data JPA", value: "data-jpa" },
                    { name: "Spring Security", value: "security" },
                    { name: "MongoDB", value: "data-mongodb" },
                    { name: "SQL", value: "mysql" },
                    { name: "Lombok", value: "lombok" }
                ]
            }
        ]);

        await generateProject(projectName, answers);
    });

program.parse();

async function generateProject(projectName, options) {
    const spinner = ora("Downloading Spring Boot project...").start();

    const url = "https://start.spring.io/starter.zip";

    const params = {
        type: options.build === "maven" ? "maven-project" : "gradle-project",
        language: "java",
        javaVersion: options.java,
        groupId: "com.example",
        artifactId: projectName,
        name: projectName,
        packageName: `com.example.${projectName}`,
        dependencies: options.deps.join(",")
    };

    const response = await axios.get(url, {
        params,
        responseType: "stream"
    });

    await response.data.pipe(unzipper.Extract({ path: projectName })).promise();

    spinner.succeed("Spring Boot project created!");

    createFolders(path.join(projectName, "src", "main", "java", "com", "example", projectName));


    console.log(chalk.cyan("\nNext steps:"));
    console.log(`  cd ${projectName}`);
    if (options.build === "maven") {
        console.log(`  ./mvnw spring-boot:run\n`);
    } else {
        console.log(`  ./gradlew bootRun\n`);
    }
}
