import type { Certification } from "../types";

export const aiPractitioner: Certification = {
  slug: "aws-ai-practitioner",
  title: "AWS Certified AI Practitioner",
  code: "AIF-C01",
  level: "Foundational",
  overview: "Learn to match business problems to AI techniques, evaluate where generative AI fits, and explain the controls an AWS AI workload needs.",
  eligibility: "AWS does not require a prior certification or training course. This exam suits learners who work with or want to understand AI on AWS without needing to build and deploy models as part of their job.",
  exam: {
    questions: 65,
    minutes: 90,
    priceUsd: 100,
    passingScore: 700,
    format: "Multiple choice, multiple response, ordering, and matching",
  },
  resources: [
    { label: "AWS exam guide", href: "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html" },
    { label: "AWS certification and scheduling", href: "https://aws.amazon.com/certification/certified-ai-practitioner/" },
  ],
  domains: [
    {
      slug: "ai-ml-fundamentals", title: "AI and ML fundamentals", weight: 20,
      objective: "Identify common ML tasks and explain how a model is built, evaluated, and used.",
      guide: { title: "Match the task to the learning approach", summary: "Start with the output you need. A category suggests classification, a numeric target suggests regression, and unlabeled groups suggest clustering. Reserve a holdout set for an estimate of performance on new data.", exercise: "For a queue of support tickets, sketch a classifier for routing and a separate model for predicting resolution time. Give each a target and a metric." },
      concepts: [
        { name: "Supervised learning", description: "Learns a relationship between inputs and known labels or numeric targets." },
        { name: "Clustering", description: "Groups similar observations without preassigned labels." },
      ],
      rule: "Pick a metric based on which errors cost the business more.",
      questions: [
        { prompt: "Which task predicts a numeric delivery time?", choices: ["Clustering", "Regression", "Classification", "Dimensionality reduction"], correct: 1, explanation: "Regression predicts a numeric quantity such as elapsed time." },
        { prompt: "What is the role of a held-out test set?", choices: ["Tune hyperparameters after every training run", "Provide extra rows for model fitting", "Estimate performance on unseen examples", "Set the class labels"], correct: 2, explanation: "An untouched test set gives a separate estimate of generalization." },
        { prompt: "A fraud review team wants to find as many confirmed fraud cases as possible. Which metric measures the share of actual fraud cases detected?", choices: ["Precision", "Accuracy", "Specificity", "Recall"], correct: 3, explanation: "Recall measures true positives as a share of all actual positives." },
      ],
    },
    {
      slug: "genai-fundamentals", title: "Generative AI fundamentals", weight: 24,
      objective: "Describe generative model capabilities, limits, and business uses.",
      guide: { title: "Evaluate a generative AI use case", summary: "Define what a good output looks like before selecting a model. Compare answer quality, latency, and cost on representative inputs. Where mistakes carry consequences, design a review path.", exercise: "For response drafting, write three acceptance criteria covering accuracy, tone, and escalation." },
      concepts: [
        { name: "Tokens", description: "Units a language model processes. Input and output token counts affect context usage and often cost." },
        { name: "Hallucination", description: "A fluent output that contains unsupported or incorrect information." },
      ],
      rule: "Use representative evaluation examples and include cases where the model should abstain.",
      questions: [
        { prompt: "Which workload is a direct use of generative AI?", choices: ["Sorting transactions by date", "Aggregating a numeric column", "Drafting a summary of customer feedback", "Enforcing a static access policy"], correct: 2, explanation: "Summarization generates a new text output from source material." },
        { prompt: "What does a model's context window constrain?", choices: ["How much tokenized content it can handle in a request", "The number of organizations allowed to access it", "How often its documentation can change", "The number of records in a training database"], correct: 0, explanation: "The context window limits the tokens available for the model's inputs and outputs." },
        { prompt: "Which measurement best checks a generated support answer for hallucinations?", choices: ["Response length", "Token cost", "Median latency", "Whether claims are supported by the approved documentation"], correct: 3, explanation: "Checking claims against the source directly tests factual grounding." },
      ],
    },
    {
      slug: "foundation-models", title: "Foundation model applications", weight: 28,
      objective: "Select an approach for prompting, grounding, adapting, and evaluating foundation models.",
      guide: { title: "Choose prompting, retrieval, or tuning", summary: "Start with clear instructions and examples. Retrieve source passages when answers depend on facts that change. Evaluate fine-tuning when the recurring gap is model behavior and you have suitable training examples.", exercise: "Design an assistant that cites weekly policy changes. Write down which data you index and how you verify citations." },
      concepts: [
        { name: "Retrieval-augmented generation", description: "Finds relevant material at request time and provides it as context for generation." },
        { name: "Embeddings", description: "Vector representations used to compare items by similarity." },
      ],
      rule: "Choose retrieval when new or private facts need to appear in answers with traceable sources.",
      questions: [
        { prompt: "Which approach fits a chatbot that answers from a frequently updated internal handbook?", choices: ["Increase the output token cap", "Retrieve current handbook passages for each query", "Compress the model weights", "Run a weekly classification job"], correct: 1, explanation: "Retrieval supplies current facts directly and makes citations possible." },
        { prompt: "What does few-shot prompting provide?", choices: ["Example inputs and desired outputs in the prompt", "New weights trained for the task", "A copy of the entire data warehouse", "A dedicated endpoint per example"], correct: 0, explanation: "Few-shot prompts demonstrate the intended behavior through examples." },
        { prompt: "Which service provides managed API access to a selection of foundation models on AWS?", choices: ["Amazon CloudWatch", "AWS Key Management Service", "Amazon Bedrock", "Amazon Route 53"], correct: 2, explanation: "Amazon Bedrock provides managed access to foundation models." },
      ],
    },
    {
      slug: "responsible-ai", title: "Responsible AI", weight: 14,
      objective: "Recognize fairness, transparency, and safety risks and choose suitable mitigations.",
      guide: { title: "Review outcomes across groups", summary: "A strong average can hide a weak outcome for a smaller group. Evaluate representative slices, document trade-offs, and create a way to escalate high-impact decisions.", exercise: "For a generated benefits summary, describe how you would test accessibility and verify interpretation before sending it." },
      concepts: [
        { name: "Fairness evaluation", description: "Checks how outcomes and errors differ across relevant groups." },
        { name: "Human oversight", description: "Defines who reviews, overrides, or escalates a system decision." },
      ],
      rule: "Evaluate slices that match real risks and assign someone to review harmful outcomes.",
      questions: [
        { prompt: "Which check helps uncover uneven error rates across user groups?", choices: ["Total token count", "Aggregate throughput", "Average storage size", "Performance by relevant group"], correct: 3, explanation: "Slice-level metrics expose differences hidden by aggregate evaluation." },
        { prompt: "What makes an AI disclosure actionable for users?", choices: ["A general statement in an internal dashboard", "A visible explanation of AI involvement and a way to request review", "A larger training set", "A lower sampling temperature"], correct: 1, explanation: "A visible disclosure and review path help people understand and contest outcomes." },
        { prompt: "When rating a model on safety, which evaluation set offers the strongest first signal?", choices: ["Only enthusiastic user feedback", "Only examples the model got right in development", "Representative routine and high-risk edge cases", "Random strings with no relation to the workload"], correct: 2, explanation: "Coverage of routine and high-risk cases checks expected behavior and consequential failures." },
      ],
    },
    {
      slug: "security-governance", title: "AI security and governance", weight: 14,
      objective: "Explain access controls, data protections, and evidence needed to govern AI workloads.",
      guide: { title: "Map who can access each data source", summary: "Identify where prompts, source documents, logs, and responses are stored. Restrict access to the minimum needed and capture configuration changes for review.", exercise: "Draw the data flow for an internal assistant and mark where to apply permissions, encryption, and logging." },
      concepts: [
        { name: "Least privilege", description: "Grants an identity only the actions and resources it needs for its task." },
        { name: "Audit trail", description: "Records actions and actors so changes can be investigated later." },
      ],
      rule: "Enforce document permissions before source text enters the model context.",
      questions: [
        { prompt: "An app needs to read a single approved S3 prefix. What should its role allow?", choices: ["Read only the approved objects", "Read every bucket in the account", "Manage all S3 policies", "Write any object in the approved bucket"], correct: 0, explanation: "The role should grant the needed read operation on the narrow resource set." },
        { prompt: "Which AWS service records supported account API activity for audit?", choices: ["Amazon SageMaker Model Registry", "Amazon Bedrock Knowledge Bases", "AWS CloudTrail", "Amazon Route 53"], correct: 2, explanation: "CloudTrail records supported API events, including the actor and action." },
        { prompt: "How should a shared RAG assistant enforce document-level authorization?", choices: ["Ask the model to hide unauthorized excerpts after retrieval", "Filter retrieval using the requester's permissions", "Give every user a common service account identity", "Discard citations from responses"], correct: 1, explanation: "Enforce authorization before context assembly so restricted text never reaches the model." },
      ],
    },
  ],
  plan: [
    { title: "Week 1 · Establish the vocabulary", task: "Classify business scenarios by model task and compare the cost and risks of AI-generated outputs.", domains: ["ai-ml-fundamentals", "genai-fundamentals"] },
    { title: "Week 2 · Build a grounded workflow", task: "Sketch a retrieval flow, create an evaluation set, and explain how you would handle unsupported answers.", domains: ["foundation-models"] },
    { title: "Week 3 · Review and apply controls", task: "Review group performance and data access, then take the readiness check and a timed mini mock.", domains: ["responsible-ai", "security-governance"] },
  ],
  cases: [
    { title: "A handbook that changes every Friday", scenario: "A people team wants employees to ask questions against approved policies that are updated weekly. Employees must see the supporting policy text.", decision: "Use request-time retrieval against the approved, versioned corpus. Return citations and route questions without evidence to a human reviewer.", domain: "foundation-models" },
    { title: "A shared assistant across departments", scenario: "Two departments share an assistant but hold different permissions to source content.", decision: "Attach access metadata to the index and filter each retrieval request using the authenticated caller’s permissions.", domain: "security-governance" },
  ],
  faq: [
    { question: "Do I need to train a model before taking the exam?", answer: "The exam focuses on understanding and applying AI concepts. Hands-on exercises can help you recognize where services fit." },
    { question: "Does 70% on a practice set equal the AWS passing score?", answer: "AWS uses a scaled score. Practice percentages show how you did on the questions in that set." },
  ],
};
