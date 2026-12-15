import swaggerJsdoc from "swagger-jsdoc";
import workflowPaths from "./workflow.openapi.json" with {type:"json"};
import logisticsPaths from "./logistics.openapi.json" with {type:"json"};
import stockWorkflowPaths from "./stock-workflow.openapi.json" with {type:"json"};

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Pentagon ERP API",
      version: "1.0.0",
      description: "API Documentation",
    },
    components: {securitySchemes:{cookieAuth:{type:"apiKey",in:"cookie",name:"access_token"}}},
    servers: [
      {
        // url: "http://localhost:4000/api/v1",
        url: process.env.SWAGGER_API_URL || "/api/v1",
      },
    ],
  },
  apis: ["./src/routes/*.js"],
};
// console.log("options", options.definition.servers[0].url);
const swaggerSpec = swaggerJsdoc(options);
swaggerSpec.paths = {...swaggerSpec.paths,...logisticsPaths,...workflowPaths,...stockWorkflowPaths};

export default swaggerSpec;
