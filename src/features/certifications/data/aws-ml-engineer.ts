import type { Certification } from "../types";

export const mlEngineer: Certification = {
  slug: "aws-ml-engineer-associate",
  title: "AWS Certified Machine Learning Engineer – Associate",
  code: "MLA-C02",
  level: "Associate",
  overview: "Prepare to build, deploy, observe, and secure production ML and generative AI workloads using SageMaker AI, Bedrock, and supporting AWS services.",
  eligibility: "AWS does not require a prior certification or training course. AWS recommends at least a year of experience with ML engineering services on AWS and a year in a related technical role.",
  exam: {
    questions: 85,
    minutes: 170,
    priceUsd: 75,
    passingScore: 720,
    format: "Multiple choice and multiple response",
    phase: "Beta",
    note: "Question count, duration, and price are for the updated English beta. The passing score is the scaled threshold published for the standard exam. Check AWS for availability and beta terms.",
  },
  resources: [
    { label: "AWS MLA-C02 exam guide", href: "https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html" },
    { label: "AWS certification and beta registration", href: "https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/" },
  ],
  domains: [
    {
      slug: "data-preparation", title: "Data preparation for ML and AI", weight: 28,
      objective: "Ingest, transform, split, validate, and prepare datasets for ML and AI workloads.",
      guide: { title: "Build a reproducible data split", summary: "Choose the split boundary based on how the model will be used. Hold back future periods for forecasting and keep related observations together where identity could leak.", exercise: "Design a dataset contract for fraud prediction. Record the time each feature becomes available and define how the pipeline handles unknown categories." },
      concepts: [
        { name: "Data leakage", description: "Training or evaluation uses information that would be unavailable at inference time." },
        { name: "Data contract", description: "Defines the schema, required fields, and expected ranges a pipeline checks before training." },
      ],
      rule: "Fit transforms on the training set and reuse their fitted parameters for validation, test, and inference.",
      questions: [
        { prompt: "How should you evaluate a model that predicts next month's demand?", choices: ["Randomly mix years across both sets", "Hold out the most recent period", "Use the training loss as the only estimate", "Sample only the highest-demand days"], correct: 1, explanation: "A chronological split reflects prediction on future data." },
        { prompt: "Where should a standard scaler's mean and variance be fitted?", choices: ["Only on the test set", "Independently on each split", "On the training set only", "On all observations before splitting"], correct: 2, explanation: "Training-only fitting prevents the evaluation data influencing the learned preprocessing." },
        { prompt: "A feature for predicting lost parcels includes whether the delivery claim was approved. What should you check first?", choices: ["Whether claim approval is available at prediction time", "Whether the feature is formatted as a JSON number", "Whether the training instance has a GPU", "Whether the target column name is short enough"], correct: 0, explanation: "An outcome recorded after the prediction moment can leak the target." },
      ],
    },
    {
      slug: "model-development", title: "ML and foundation model development", weight: 24,
      objective: "Choose modeling approaches, run experiments, evaluate results, and manage model versions.",
      guide: { title: "Design an evaluation before training", summary: "Compare the simplest useful baseline with candidates using the same evaluation data and budget. Version model artifacts alongside the configuration, data reference, and reported metrics.", exercise: "Define offline checks and one production metric for two fraud models with different alert volumes." },
      concepts: [
        { name: "Hyperparameter tuning", description: "Searches training configuration choices using a validation objective." },
        { name: "Model registry", description: "Tracks versions, artifacts, metrics, and approval status for deployment." },
      ],
      rule: "Select using validation data and keep the final evaluation set independent.",
      questions: [
        { prompt: "What is the primary purpose of a model registry?", choices: ["Run live inference on every request", "Replace your experiment datasets", "Handle model input routing by itself", "Track versions and approval status before deployment"], correct: 3, explanation: "A registry records the model artifacts, versions, and approval information teams need to promote models." },
        { prompt: "Which data should drive hyperparameter selection?", choices: ["Held-out final test data from every run", "Validation data or cross-validation folds", "Production labels from after model retirement", "Just the training objective"], correct: 1, explanation: "Validation data supports model selection while preserving an independent final test." },
        { prompt: "What should a team compare before switching to a more expensive foundation model?", choices: ["Its release date and parameter count only", "Its name against the project naming scheme", "Quality, latency, and cost on representative inputs", "The size of the service documentation"], correct: 2, explanation: "Representative workloads reveal whether higher quality is worth the operational cost." },
      ],
    },
    {
      slug: "deployment-orchestration", title: "Deployment and workflow orchestration", weight: 24,
      objective: "Choose inference infrastructure and automate reproducible training and deployment workflows.",
      guide: { title: "Select the endpoint around the workload", summary: "Identify latency requirements, request size, traffic pattern, and how results are consumed. Set approval gates between training and deployment and keep a dependable rollback target.", exercise: "Compare an interactive risk lookup with a nightly scoring job. Specify the infrastructure and how results reach downstream services." },
      concepts: [
        { name: "Batch inference", description: "Scores accumulated records as a job, with results consumed after processing." },
        { name: "Canary rollout", description: "Exposes a small traffic share to a new version before broad promotion." },
      ],
      rule: "Choose inference mode from actual traffic and latency needs, then establish a rollback trigger before promotion.",
      questions: [
        { prompt: "A retailer scores a day's accumulated records each night without a synchronous response requirement. Which inference mode best fits?", choices: ["A real-time endpoint for every record", "An interactive notebook", "Batch inference", "A separate training job per record"], correct: 2, explanation: "Batch inference processes stored records as a job without maintaining a live request path." },
        { prompt: "How should a new model version reach production with a small initial blast radius?", choices: ["Route a small percentage of requests to it and monitor metrics", "Replace all instances before reviewing metrics", "Remove the previous model artifacts", "Roll out only after disabling alarms"], correct: 0, explanation: "A canary rollout limits exposure while giving the team data to promote or roll back." },
        { prompt: "Which workflow boundary keeps model training reproducible while preserving a manual promotion decision?", choices: ["A person changes the production endpoint before tests", "The endpoint trains a new model at the first request", "Two unrelated notebooks store artifacts under mutable names", "A pipeline registers evaluated artifacts and deploys approved versions"], correct: 3, explanation: "An explicit approval gate separates reproducible model production from deployment." },
      ],
    },
    {
      slug: "monitoring-security", title: "Operations, monitoring, and security", weight: 24,
      objective: "Monitor inputs, infrastructure, and model behavior and apply access, auditing, and cost controls.",
      guide: { title: "Monitor the data and the decisions", summary: "Track service health and input distributions separately. Add task quality checks when labels arrive. Configure alert owners and minimize what inference logs retain.", exercise: "Draft a runbook for a sudden shift in feature values and a separate response for an increase in inference latency." },
      concepts: [
        { name: "Data drift", description: "A change in the distribution of inputs over time." },
        { name: "Model quality monitoring", description: "Tracks predictive performance against ground truth once labels are available." },
      ],
      rule: "Treat drift as an investigation signal and confirm degradation before deciding to retrain.",
      questions: [
        { prompt: "Which signal directly indicates data drift?", choices: ["A changed distribution of an input feature", "An increased endpoint instance count", "A decrease in inference response time", "A newly published model version"], correct: 0, explanation: "Data drift concerns the distribution of observed features." },
        { prompt: "Conversion labels arrive two weeks after prediction. How should you monitor model quality?", choices: ["Treat low latency as accurate prediction", "Use input distribution checks as the only quality signal", "Join predictions to available labels once they mature", "Replace ground truth with the predicted classes"], correct: 2, explanation: "A delayed ground-truth join lets you score performance when real outcomes are available." },
        { prompt: "What should an inference service log when prompts may contain customer identifiers?", choices: ["All prompts by default", "Only the operational fields needed, with sensitive values removed and access limited", "Raw requests in a broadly readable bucket", "Every prompt with its identifier copied into a metric label"], correct: 1, explanation: "Data minimization and access control reduce exposure while preserving observability." },
      ],
    },
  ],
  plan: [
    { title: "Week 1 · Prepare trustworthy training data", task: "Sketch ingestion and validation, choose a split that matches the prediction horizon, and document your data contract.", domains: ["data-preparation"] },
    { title: "Week 2 · Evaluate models and release safely", task: "Compare a baseline with a candidate, register the selected version, and design a rollout with an approval gate.", domains: ["model-development", "deployment-orchestration"] },
    { title: "Week 3 · Operate the workload", task: "Write monitoring and rollback rules for input drift and delayed labels. Take the readiness check and timed mini mock.", domains: ["monitoring-security"] },
  ],
  cases: [
    { title: "Fraud labels arrive after chargeback", scenario: "The ML team sees a feature distribution shift today but confirmed fraud labels take two weeks.", decision: "Investigate input and ingestion changes now. Compare delayed outcomes with stored predictions when labels mature, and use both signals to decide whether to retrain.", domain: "monitoring-security" },
    { title: "A ranking model is ready for promotion", scenario: "An offline candidate exceeds baseline quality, but production latency must stay within the existing target.", decision: "Register the approved candidate, direct a small traffic share to it, and monitor latency and error rates before promoting or rolling back.", domain: "deployment-orchestration" },
  ],
  faq: [
    { question: "Which exam version do these materials cover?", answer: "The study plan and practice sets cover the updated MLA-C02 objectives. Consult the AWS registration page for the current delivery options." },
    { question: "Should I study generative AI for MLA-C02?", answer: "Yes. Include foundation models, retrieval, and the operational concerns of AI workflows alongside traditional ML." },
  ],
};
