export interface Example {
  id: string;
  name: string;
  description: string;
  format: "json" | "mermaid" | "dot" | "huggingface";
  input: string;
  tag?: "model" | "agent" | "infra" | "knowledge" | "code";
}

const AGENT_WORKFLOW = `flowchart TD
  U((User)) --> P[Planner]
  P --> R{Route}
  R -->|search| S[Web Search Tool]
  R -->|code| C[Code Executor]
  R -->|none| A[Answer Drafter]
  S --> A
  C --> A
  A --> Q[Quality Critic]
  Q -->|revise| A
  Q -->|ok| O((Final Answer))
`;

const KNOWLEDGE_GRAPH = JSON.stringify(
  {
    name: "Mini Knowledge Graph — Foundation Models",
    nodes: [
      { id: "transformer", label: "Transformer", kind: "concept", level: 1, badges: [{ label: "2017", variant: "info" }] },
      { id: "attention", label: "Self-Attention", kind: "concept", level: 1 },
      { id: "bert", label: "BERT", kind: "module", level: 1 },
      { id: "gpt", label: "GPT", kind: "module", level: 1 },
      { id: "t5", label: "T5", kind: "module", level: 1 },
      { id: "llama", label: "LLaMA", kind: "module", level: 1, badges: [{ label: "open", variant: "success" }] },
      { id: "moe", label: "Mixture of Experts", kind: "concept", level: 2 },
      { id: "rlhf", label: "RLHF", kind: "concept", level: 2 },
      { id: "instruct", label: "Instruction Tuning", kind: "concept", level: 2 },
    ],
    edges: [
      { source: "attention", target: "transformer", kind: "dependency" },
      { source: "transformer", target: "bert", kind: "dependency" },
      { source: "transformer", target: "gpt", kind: "dependency" },
      { source: "transformer", target: "t5", kind: "dependency" },
      { source: "transformer", target: "llama", kind: "dependency" },
      { source: "moe", target: "llama", kind: "dependency", animated: true },
      { source: "rlhf", target: "gpt", kind: "dependency", animated: true },
      { source: "instruct", target: "llama", kind: "dependency" },
    ],
  },
  null,
  2
);

const KUBERNETES = `flowchart LR
  subgraph cluster[Kubernetes Cluster]
    direction LR
    api[(API Server)]
    sched(Scheduler)
    cm(Controller Manager)
    etcd[(etcd)]
    api --- etcd
    sched --> api
    cm --> api
  end
  subgraph node1[Node 1]
    kubelet1[Kubelet]
    proxy1[kube-proxy]
    pod1[/Pod A/]
    pod2[/Pod B/]
    kubelet1 --> pod1
    kubelet1 --> pod2
  end
  subgraph node2[Node 2]
    kubelet2[Kubelet]
    proxy2[kube-proxy]
    pod3[/Pod C/]
    kubelet2 --> pod3
  end
  api --> kubelet1
  api --> kubelet2
  ingress((Ingress)) --> proxy1
  ingress --> proxy2
`;

const DOT_EXAMPLE = `digraph G {
  rankdir=LR;
  user [label="User"];
  api [label="API Gateway"];
  auth [label="Auth Service"];
  db [label="Postgres"];
  cache [label="Redis"];
  worker [label="Background Worker"];
  user -> api;
  api -> auth;
  api -> cache;
  api -> db;
  worker -> db;
  worker -> cache;
}
`;

export const EXAMPLES: Example[] = [
  {
    id: "llama-3.2-1b",
    name: "Llama 3.2 1B",
    description: "Meta's small Llama 3.2 architecture, fully expanded with GQA, RMSNorm and SwiGLU.",
    format: "huggingface",
    input: "meta-llama/Llama-3.2-1B",
    tag: "model",
  },
  {
    id: "qwen2.5-0.5b",
    name: "Qwen 2.5 0.5B",
    description: "Tiny Qwen decoder model.",
    format: "huggingface",
    input: "Qwen/Qwen2.5-0.5B",
    tag: "model",
  },
  {
    id: "agent-workflow",
    name: "Agent Workflow",
    description: "A planner-tool-critic style agent loop in Mermaid.",
    format: "mermaid",
    input: AGENT_WORKFLOW,
    tag: "agent",
  },
  {
    id: "knowledge-graph",
    name: "Foundation Model Knowledge Graph",
    description: "Concepts and architectures around modern LLMs.",
    format: "json",
    input: KNOWLEDGE_GRAPH,
    tag: "knowledge",
  },
  {
    id: "kubernetes",
    name: "Kubernetes Cluster",
    description: "Control plane & nodes high-level diagram.",
    format: "mermaid",
    input: KUBERNETES,
    tag: "infra",
  },
  {
    id: "microservices-dot",
    name: "Microservices (DOT)",
    description: "A typical web app service graph in Graphviz.",
    format: "dot",
    input: DOT_EXAMPLE,
    tag: "infra",
  },
];
