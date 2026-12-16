/**
 * Company Simulation Data - Single Source of Truth
 *
 * This file defines the canonical records for Company Simulation projects.
 * Both the Paths view (/paths and /paths/company-simulation) and Projects view (/projects and /projects/[slug])
 * consume these exact same records with shared IDs and schema.
 */

export type SimulationCompany = "Microsoft" | "Apple";
export type SimulationDifficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PRODUCTION";
export type TaskStage = "REQUIREMENTS" | "ARCHITECTURE" | "IMPLEMENTATION" | "TESTING" | "DEPLOYMENT";

export interface SimulationTask {
  id: string;
  title: string;
  detail: string;
  stage: TaskStage;
  completed?: boolean;
}

export interface CompanySimulationProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  company: SimulationCompany;
  difficulty: SimulationDifficulty;
  techStack: string[];
  estimatedHours: number;
  tasks: SimulationTask[];
  problemStatement: string;
  businessContext: string;
  architecture: string;
  requirements: string[];
  starterRepoUrl?: string;
  isCapstone?: boolean;
  status: "PUBLISHED" | "DRAFT";
  notes?: string;
  started?: boolean;
}

export const COMPANY_SIMULATIONS: CompanySimulationProject[] = [
  // ── Microsoft Simulations ──────────────────────────────────────────────
  {
    id: "sim-msft-copilot-orchestrator",
    slug: "microsoft-copilot-orchestrator",
    title: "Microsoft 365 Copilot Task Orchestrator",
    summary:
      "Enterprise AI agent built on Semantic Kernel and Azure OpenAI to plan and execute multi-turn workplace tasks across Microsoft Graph and Teams.",
    description:
      "Enterprise AI agent built on Semantic Kernel and Azure OpenAI to plan and execute multi-turn workplace tasks across Microsoft Graph and Teams.",
    company: "Microsoft",
    difficulty: "INTERMEDIATE",
    techStack: ["Azure OpenAI", "Semantic Kernel", "Microsoft Graph API", "Python", "FastAPI"],
    estimatedHours: 18,
    problemStatement:
      "Build a Microsoft Copilot plugin agent that handles complex user intents (such as 'Prepare executive briefing from recent Teams meetings and unread emails from VP'), plans intermediate steps, verifies permissions, and executes deterministic actions.",
    businessContext:
      "Knowledge workers spend up to 25% of their day switching between Teams, Outlook, and Sharepoint. A grounded Copilot orchestrator with safe tool dispatch automates cross-app workflows without data exfiltration.",
    architecture:
      "FastAPI backend → Microsoft Entra ID OAuth token validation → Semantic Kernel Plan-and-Execute engine → Azure OpenAI GPT-4o function calling → Microsoft Graph REST SDK → Audit logger & compliance telemetry.",
    requirements: [
      "OAuth 2.0 on-behalf-of flow with scoped Graph permissions",
      "Semantic Kernel planner with step-level validation",
      "Explicit confirmation step before sending messages or scheduling meetings",
      "Sub-2s response latency for intent resolution",
      "Full audit trace recorded in structured JSON format",
    ],
    starterRepoUrl: "https://github.com/microsoft/semantic-kernel",
    isCapstone: false,
    status: "PUBLISHED",
    notes: "",
    tasks: [
      {
        id: "msft-task-1",
        title: "Define Graph API scope & authentication contract",
        detail: "Configure App Registrations in Entra ID with least-privilege delegated scopes for Mail, Calendar, and Chats.",
        stage: "REQUIREMENTS",
        completed: false,
      },
      {
        id: "msft-task-2",
        title: "Design Semantic Kernel planner & tool boundaries",
        detail: "Specify native skills and semantic plugins; architect fallback mechanisms when API rate limits are encountered.",
        stage: "ARCHITECTURE",
        completed: false,
      },
      {
        id: "msft-task-3",
        title: "Implement tool skills for Outlook & Teams",
        detail: "Write Python functions utilizing Microsoft Graph SDK to fetch threads, summarize transcripts, and draft responses.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "msft-task-4",
        title: "Build streaming response pipeline with human confirmation",
        detail: "Implement token streaming via Server-Sent Events with an interactive approval gate for high-impact actions.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "msft-task-5",
        title: "Write automated evaluation suite for intent accuracy",
        detail: "Test 40 synthetic workplace scenarios assessing tool selection accuracy, parameter extraction, and boundary enforcement.",
        stage: "TESTING",
        completed: false,
      },
      {
        id: "msft-task-6",
        title: "Package & deploy to Azure Container Apps",
        detail: "Containerize the service with Docker, configure Azure Managed Identity, and setup Application Insights alerts.",
        stage: "DEPLOYMENT",
        completed: false,
      },
    ],
  },
  {
    id: "sim-msft-azure-hybrid-rag",
    slug: "microsoft-azure-hybrid-rag",
    title: "Azure AI Enterprise Hybrid Search & RAG",
    summary:
      "High-throughput knowledge retrieval system using Azure AI Search with vector embeddings, BM25 keyword matching, semantic reranking, and Cosmos DB session memory.",
    description:
      "High-throughput knowledge retrieval system using Azure AI Search with vector embeddings, BM25 keyword matching, semantic reranking, and Cosmos DB session memory.",
    company: "Microsoft",
    difficulty: "ADVANCED",
    techStack: ["Azure AI Search", "Azure Cosmos DB", "Python", "LangChain", "Azure Functions"],
    estimatedHours: 24,
    problemStatement:
      "Implement an enterprise-grade document search and retrieval engine that fuses vector search (Ada-002 / text-embedding-3) with keyword BM25 and Azure semantic reranking, ensuring strict document-level ACL access filtering.",
    businessContext:
      "Enterprise legal and compliance teams query confidential repos where standard vector search returns false positives and leaks confidential materials across department silos. Hybrid search with security trimming solves both.",
    architecture:
      "Azure Blob storage trigger → Azure Functions chunking & vectorization → Azure AI Search with vector + BM25 index and Reciprocal Rank Fusion → Semantic Reranker → Azure Cosmos DB conversation state → Azure OpenAI generation.",
    requirements: [
      "Hybrid retrieval fusing dense vector vectors and BM25 text search",
      "Azure AI Search Semantic Reranker integration",
      "Document security filtering matching user role claims",
      "Grounding evaluation: faithfulness and answer relevancy metrics >= 0.88",
      "Azure Cosmos DB session cache with TTL expiration",
    ],
    starterRepoUrl: "https://github.com/Azure-Samples/azure-search-openai-demo",
    isCapstone: false,
    status: "PUBLISHED",
    notes: "",
    tasks: [
      {
        id: "msft-rag-1",
        title: "Define corpus schema & access control taxonomy",
        detail: "Design document metadata schema including department tags, confidentiality classifications, and timestamp filters.",
        stage: "REQUIREMENTS",
        completed: false,
      },
      {
        id: "msft-rag-2",
        title: "Design two-tier hybrid search topology",
        detail: "Architect index schema with HNSW vector profile, BM25 text analyzer, and semantic configuration for reranking.",
        stage: "ARCHITECTURE",
        completed: false,
      },
      {
        id: "msft-rag-3",
        title: "Build idempotent document ingestion worker",
        detail: "Implement Azure Function worker to chunk PDF/Word files, extract tables, generate embeddings, and upsert documents.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "msft-rag-4",
        title: "Implement hybrid query & citation generator",
        detail: "Query Azure AI Search with filter expressions, fuse rankings with RRF, and format response with exact citation markers.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "msft-rag-5",
        title: "Run automated retrieval evaluation benchmark",
        detail: "Measure Recall@5, Mean Reciprocal Rank (MRR), and citation grounding across a curated 50-query test benchmark.",
        stage: "TESTING",
        completed: false,
      },
      {
        id: "msft-rag-6",
        title: "Deploy infrastructure via Azure Bicep & instrument telemetry",
        detail: "Provision production resources with infrastructure-as-code and configure Azure Monitor log queries for search latency.",
        stage: "DEPLOYMENT",
        completed: false,
      },
    ],
  },

  // ── Apple Simulations ──────────────────────────────────────────────────
  {
    id: "sim-apple-intelligence-intent",
    slug: "apple-intelligence-intent-parser",
    title: "Apple Intelligence On-Device Semantic Parser",
    summary:
      "Privacy-preserving on-device semantic intent parser simulating Apple Intelligence App Intents schema routing and local model execution.",
    description:
      "Privacy-preserving on-device semantic intent parser simulating Apple Intelligence App Intents schema routing and local model execution.",
    company: "Apple",
    difficulty: "BEGINNER",
    techStack: ["Swift", "Python", "App Intents", "CoreML", "Small Language Models"],
    estimatedHours: 14,
    problemStatement:
      "Create an on-device natural language semantic parser that maps natural speech queries ('Send that draft note about project roadmap to Sarah') to structured Apple App Intents with zero cloud network calls.",
    businessContext:
      "Apple's privacy commitment requires that personal context, calendar data, and messaging intents are evaluated directly on device using Neural Engine silicon without external network exfiltration.",
    architecture:
      "User input utterance → On-device Tokenizer & CoreML Small Language Model → Intent classifier & slot filler → App Intents schema validator → Swift client execution handler with sandboxed storage.",
    requirements: [
      "100% offline local inference execution using CoreML format",
      "Support for 8 core system intent schemas (Notes, Calendar, Reminders, Messages)",
      "Strict parameter slot extraction with type validation",
      "Sub-50ms inference latency on simulated Apple Neural Engine",
      "Zero telemetry network outbound connections",
    ],
    starterRepoUrl: "https://developer.apple.com/documentation/appintents",
    isCapstone: false,
    status: "PUBLISHED",
    notes: "",
    tasks: [
      {
        id: "apple-intent-1",
        title: "Define App Intents schema & slot taxonomy",
        detail: "Specify strongly-typed Swift/Python protocol schemas for device actions with required and optional parameters.",
        stage: "REQUIREMENTS",
        completed: false,
      },
      {
        id: "apple-intent-2",
        title: "Architect zero-leakage local execution graph",
        detail: "Design pipeline separating sandboxed on-device intent parsing from application state mutation.",
        stage: "ARCHITECTURE",
        completed: false,
      },
      {
        id: "apple-intent-3",
        title: "Train and quantize lightweight CoreML intent model",
        detail: "Export and quantize an intent classification transformer to 4-bit CoreML package optimized for Apple Neural Engine.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "apple-intent-4",
        title: "Build App Intents dispatch adapter",
        detail: "Implement slot resolution handler linking parsed entities to corresponding system action handlers.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "apple-intent-5",
        title: "Audit network traffic & latency benchmark",
        detail: "Run packet-level network monitoring to verify zero outbound egress and profile CPU/memory footprint.",
        stage: "TESTING",
        completed: false,
      },
      {
        id: "apple-intent-6",
        title: "Package as reusable Apple Swift Package (SPM)",
        detail: "Bundle model artifacts and client interfaces into an SPM package with automated unit test suite.",
        stage: "DEPLOYMENT",
        completed: false,
      },
    ],
  },
  {
    id: "sim-apple-spatial-coreml",
    slug: "apple-spatial-coreml-agent",
    title: "Apple Spatial Multimodal Perception Agent",
    summary:
      "Spatial computing multimodal perception pipeline for Apple Vision Pro, fusing real-time spatial scene understanding with quantized transformer models.",
    description:
      "Spatial computing multimodal perception pipeline for Apple Vision Pro, fusing real-time spatial scene understanding with quantized transformer models.",
    company: "Apple",
    difficulty: "ADVANCED",
    techStack: ["CoreML", "visionOS SDK", "Metal Performance Shaders", "Python", "Transformers"],
    estimatedHours: 28,
    problemStatement:
      "Build a multimodal spatial perception system that receives 3D spatial anchors and stereo vision feeds from Apple Vision Pro, interprets user gesture and visual focus, and answers spatial queries in real time.",
    businessContext:
      "Spatial computing interfaces on visionOS demand sub-12 millisecond frame deadlines to prevent motion sickness while maintaining deep context over the physical workspace.",
    architecture:
      "visionOS ARKit spatial anchor provider → Metal Performance Shaders frame pre-processing → CoreML Vision-Language perception model → Spatial coordinate grounder → RealityKit 3D contextual overlay annotation.",
    requirements: [
      "Process 3D bounding volumes and depth coordinates in spatial space",
      "Model inference executed on device with CoreML ANE / GPU acceleration",
      "Sub-12ms frame processing pipeline budget",
      "Spatial context grounding linking physical objects to semantic labels",
      "Interactive RealityKit 3D annotation rendering",
    ],
    starterRepoUrl: "https://developer.apple.com/augmented-reality/visionos/",
    isCapstone: false,
    status: "PUBLISHED",
    notes: "",
    tasks: [
      {
        id: "apple-spatial-1",
        title: "Define 3D coordinate space & perception contract",
        detail: "Formulate spatial transform coordinate system and bounding box schema for ARKit scene perception.",
        stage: "REQUIREMENTS",
        completed: false,
      },
      {
        id: "apple-spatial-2",
        title: "Architect low-latency Metal-CoreML pipeline",
        detail: "Design asynchronous double-buffered pipeline keeping display render loop isolated from ML inference threads.",
        stage: "ARCHITECTURE",
        completed: false,
      },
      {
        id: "apple-spatial-3",
        title: "Optimize & quantize spatial vision-language model",
        detail: "Convert multimodal vision backbone to CoreML format with FP16 weights and INT8 activations.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "apple-spatial-4",
        title: "Build RealityKit 3D anchor visualizer",
        detail: "Render interactive spatial callouts anchored to physical coordinates in the simulated 3D room environment.",
        stage: "IMPLEMENTATION",
        completed: false,
      },
      {
        id: "apple-spatial-5",
        title: "Profile framerate jitter & thermal headroom",
        detail: "Validate continuous 90 FPS rendering with zero dropped frames across continuous 15-minute workloads.",
        stage: "TESTING",
        completed: false,
      },
      {
        id: "apple-spatial-6",
        title: "Deploy visionOS test simulator package",
        detail: "Package test scenario recordings with synthetic room geometry for deterministic CI/CD regression runs.",
        stage: "DEPLOYMENT",
        completed: false,
      },
    ],
  },
];

export function getCompanySimulations(): CompanySimulationProject[] {
  return COMPANY_SIMULATIONS;
}

export function getSimulationById(id: string): CompanySimulationProject | undefined {
  return COMPANY_SIMULATIONS.find((p) => p.id === id);
}

export function getSimulationBySlug(slug: string): CompanySimulationProject | undefined {
  return COMPANY_SIMULATIONS.find((p) => p.slug === slug);
}
