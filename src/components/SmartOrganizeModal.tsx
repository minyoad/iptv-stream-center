import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  Wand2, 
  CheckCircle2, 
  ArrowRight, 
  Search, 
  Filter, 
  X, 
  Layers, 
  Check, 
  AlertCircle,
  RefreshCw,
  Info,
  Building2,
  Tv2,
  MapPin,
  Bot,
  Sliders,
  Zap,
  Image as ImageIcon
} from "lucide-react";

import { safeJson } from "../utils/api";

interface SmartOrganizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
  showFeedback: (type: "success" | "error" | "info", msg: string) => void;
  onOpenAiSettings?: () => void;
}

export const SmartOrganizeModal: React.FC<SmartOrganizeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  showFeedback,
  onOpenAiSettings,
}) => {
  const [step, setStep] = useState<"config" | "preview">("config");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [applying, setApplying] = useState(false);

  // Config options
  const [organizeEngine, setOrganizeEngine] = useState<"fast" | "ai">("fast");
  const [useAi, setUseAi] = useState(false);
  const [groupingMode, setGroupingMode] = useState<"smart" | "province_only" | "keep_existing">("smart");
  const [provinceNameFormat, setProvinceNameFormat] = useState<"raw" | "suffix_local" | "suffix_province" | "suffix_channel">("raw");
  const [allowMultiGroup, setAllowMultiGroup] = useState(true);
  const [renameChannels, setRenameChannels] = useState(false);
  const [normalizeCctv, setNormalizeCctv] = useState(true);
  const [normalizeSatTv, setNormalizeSatTv] = useState(true);
  const [stripResolution, setStripResolution] = useState(false);
  const [extractIspAndProvince, setExtractIspAndProvince] = useState(true);
  const [onlyLocalChannels, setOnlyLocalChannels] = useState(false);

  // AI Provider info
  const [aiProviderName, setAiProviderName] = useState<string>("硅基流动 (Qwen2.5-7B)");

  // Preview data
  const [previewData, setPreviewData] = useState<{
    summary: {
      totalChannels: number;
      modifiedChannelsCount: number;
      nameChangesCount: number;
      groupChangesCount: number;
      sourcesUpdatedCount: number;
      newGroupsToCreate: string[];
      aiProcessedCount?: number;
      elapsedMs?: number;
      engine?: "fast_local" | "ai_hybrid";
    };
    changes: any[];
  } | null>(null);

  // Selection & Filter state in preview
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [previewFilter, setPreviewFilter] = useState<"all" | "name" | "group" | "source" | "ai">("all");
  const [previewSearch, setPreviewSearch] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchAiInfo();
    }
  }, [isOpen]);

  const fetchAiInfo = async () => {
    try {
      const res = await fetch("/api/ai/config", { headers: getAuthHeaders() });
      const data = await safeJson(res);
      if (res.ok && data.config) {
        const p = data.config.provider;
        if (p === "siliconflow") setAiProviderName("硅基流动 (" + (data.config.model?.split("/")[1] || "Qwen2.5-7B") + ")");
        else if (p === "zhipu") setAiProviderName("智谱 GLM (" + (data.config.model || "glm-4-flash") + ")");
        else if (p === "deepseek") setAiProviderName("DeepSeek (" + (data.config.model || "deepseek-chat") + ")");
        else if (p === "aliyun") setAiProviderName("阿里通义 (" + (data.config.model || "qwen-turbo") + ")");
        else if (p === "moonshot") setAiProviderName("Kimi (" + (data.config.model || "moonshot") + ")");
        else if (p === "gemini") setAiProviderName("Gemini 3.7 Flash");
        else if (p === "custom") setAiProviderName("自定义/本地 (" + (data.config.model || "Ollama") + ")");
        else setAiProviderName("内置智能规则与台标库");
      }
    } catch (e) {}
  };

  if (!isOpen) return null;

  const getAuthHeaders = (): Record<string, string> => {
    const pwd = localStorage.getItem("iptv_admin_password") || "";
    return {
      "Content-Type": "application/json",
      ...(pwd ? { "x-admin-password": pwd } : {}),
    };
  };

  const handleFetchPreview = async () => {
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/channels/smart-organize/preview", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          organizeEngine,
          useAi: organizeEngine === "ai",
          groupingMode,
          provinceNameFormat,
          allowMultiGroup,
          renameChannels,
          normalizeCctv,
          normalizeSatTv,
          stripResolution,
          extractIspAndProvince,
          onlyLocalChannels,
        }),
      });

      const data = await safeJson(res);
      if (res.ok && data.success) {
        setPreviewData(data);
        // Default select all changes
        const allIds = data.changes.map((c: any) => c.channelId);
        setSelectedChannelIds(allIds);
        setStep("preview");
      } else {
        showFeedback("error", data.error || "获取对比预览失败");
      }
    } catch (err) {
      showFeedback("error", "网络请求异常，请稍后重试");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleApplyChanges = async () => {
    if (!previewData || selectedChannelIds.length === 0) {
      showFeedback("info", "请至少勾选一个要整理的频道项目");
      return;
    }

    setApplying(true);
    try {
      const selectedChanges = previewData.changes.filter((c) =>
        selectedChannelIds.includes(c.channelId)
      );

      const res = await fetch("/api/channels/smart-organize/apply", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          selectedChanges,
          options: {
            organizeEngine,
            useAi: organizeEngine === "ai",
            groupingMode,
            provinceNameFormat,
            allowMultiGroup,
            renameChannels,
            normalizeCctv,
            normalizeSatTv,
            stripResolution,
            extractIspAndProvince,
            onlyLocalChannels
          },
        }),
      });

      const data = await safeJson(res);
      if (res.ok && data.success) {
        showFeedback("success", data.message || "智能整理成功！");
        await onSuccess();
        onClose();
      } else {
        showFeedback("error", data.error || "应用智能整理失败");
      }
    } catch (err) {
      showFeedback("error", "网络故障，未成功应用变更");
    } finally {
      setApplying(false);
    }
  };

  // Filter changes for preview
  const filteredChanges = (previewData?.changes || []).filter((item) => {
    if (previewSearch) {
      const q = previewSearch.toLowerCase();
      const matchName = item.originalName.toLowerCase().includes(q) || item.newName.toLowerCase().includes(q);
      const matchGroup = item.originalGroupNames.some((g: string) => g.toLowerCase().includes(q)) ||
        item.targetGroupNames.some((g: string) => g.toLowerCase().includes(q));
      const matchGeo = (item.detectedProvince && item.detectedProvince.toLowerCase().includes(q)) ||
        (item.detectedIsp && item.detectedIsp.toLowerCase().includes(q));
      if (!matchName && !matchGroup && !matchGeo) return false;
    }

    if (previewFilter === "name") return item.nameChanged;
    if (previewFilter === "group") return item.groupsChanged;
    if (previewFilter === "source") return item.sourcesUpdatedCount > 0;
    if (previewFilter === "ai") return Boolean(item.aiEnhanced);

    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in font-sans">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl shadow-lg ring-2 ring-white/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg">
                  频道与分组智能整理中心
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/30 border border-purple-400/40 text-purple-200 flex items-center gap-1">
                  <Bot className="w-3 h-3" />
                  AI 智能辅助
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                依托大模型与地域识别引擎，全自动提取省份网别、智能归类建组、规范化命名并补齐台标
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {step === "config" ? (
            <div className="space-y-6 animate-fade-in">
              {/* Option 0: Engine Selection (Fast Local Engine vs AI Hybrid Accelerated) */}
              <div className="bg-slate-50/90 border border-slate-200 p-5 rounded-2xl space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <h4 className="text-xs font-bold text-slate-800">0. 整理处理引擎选择</h4>
                  </div>
                  {onOpenAiSettings && (
                    <button
                      type="button"
                      onClick={onOpenAiSettings}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-indigo-700 text-[11px] font-bold rounded-lg border border-slate-200 shadow-2xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <Sliders className="w-3 h-3" />
                      <span>配置 AI 服务</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-0.5">
                  {/* Option Fast: High-speed Local Engine */}
                  <label
                    onClick={() => {
                      setOrganizeEngine("fast");
                      setUseAi(false);
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      organizeEngine === "fast"
                        ? "bg-amber-50/60 border-amber-500 ring-2 ring-amber-500/20 text-amber-950"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-amber-500" />
                          极速规则引擎 (毫秒级响应 · 推荐)
                        </span>
                        {organizeEngine === "fast" && <Check className="w-4 h-4 text-amber-600" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        ⚡ <span className="font-semibold text-amber-900">0 秒等待</span>。内置 600+ 权威电视频道知识库、全省地市提取算法，1000+ 频道仅需 0.03 秒极速生成对比，不耗 AI Token。
                      </p>
                    </div>
                  </label>

                  {/* Option AI: High-Concurrency AI Hybrid */}
                  <label
                    onClick={() => {
                      setOrganizeEngine("ai");
                      setUseAi(true);
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      organizeEngine === "ai"
                        ? "bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-bold"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Bot className="w-4 h-4 text-indigo-600" />
                          AI 深度混合加速模式
                        </span>
                        {organizeEngine === "ai" && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed font-normal">
                        🤖 本地权威库打底 + 4 线程并发调用云端大模型 (<span className="font-bold text-indigo-700">{aiProviderName}</span>)，深度识别冷门生僻频道与自建源。
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Option 1: Grouping Mode */}
              <div className="bg-slate-50/80 border border-slate-200/80 p-5 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-bold text-slate-800">1. 分组建组与划分策略</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  <label
                    onClick={() => setGroupingMode("smart")}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      groupingMode === "smart"
                        ? "bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-bold"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                          智能多维建组
                        </span>
                        {groupingMode === "smart" && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                        精细划分: 央视、卫视、港澳台、4K超清及各省地方台，省份分组统一归类
                      </p>
                    </div>
                  </label>

                  <label
                    onClick={() => setGroupingMode("province_only")}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      groupingMode === "province_only"
                        ? "bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-bold"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Tv2 className="w-3.5 h-3.5 text-indigo-600" />
                          纯省份建组
                        </span>
                        {groupingMode === "province_only" && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                        按省份直接划分地方台分组，各省份独立成组
                      </p>
                    </div>
                  </label>

                  <label
                    onClick={() => setGroupingMode("keep_existing")}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      groupingMode === "keep_existing"
                        ? "bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-bold"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-indigo-600" />
                          保留自定义分组
                        </span>
                        {groupingMode === "keep_existing" && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                        保留已有自定义分组，仅为未分类或处于默认备用分组的频道进行归类
                      </p>
                    </div>
                  </label>
                </div>

                {/* Sub-option: Province Group Naming Format */}
                <div className="pt-3 border-t border-slate-200/70 mt-3 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      省份分组命名统一风格:
                    </span>
                    <span className="text-[10px] text-slate-400">
                      💡 系统会自动优先复用现有省份分组名称，防止生成重复分组
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "raw", label: "纯省份简称", example: "广东、浙江" },
                      { id: "suffix_local", label: "带「地方」后缀", example: "广东地方、浙江地方" },
                      { id: "suffix_province", label: "全称(省/市)", example: "广东省、上海市" },
                      { id: "suffix_channel", label: "带「频道」后缀", example: "广东频道、浙江频道" },
                    ].map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setProvinceNameFormat(fmt.id as any)}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          provinceNameFormat === fmt.id
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm font-semibold"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="text-[11px] font-bold flex items-center justify-between">
                          <span>{fmt.label}</span>
                          {provinceNameFormat === fmt.id && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className={`text-[10px] mt-0.5 font-mono ${provinceNameFormat === fmt.id ? "text-indigo-100" : "text-slate-400"}`}>
                          {fmt.example}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Multi-group option */}
                <div className="pt-3 border-t border-slate-200/70">
                  <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 hover:border-indigo-300 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={allowMultiGroup}
                      onChange={(e) => setAllowMultiGroup(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 border-indigo-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        支持多重分组 (允许频道同时归入多个符合条件的分组)
                      </span>
                      <span className="text-[11px] text-indigo-800 font-medium block mt-0.5 leading-relaxed">
                        开启后，符合多特征的频道将同时加入多个分组。例如 <span className="font-mono font-bold">CCTV-5 4K</span> 将同时归入 <span className="font-mono font-bold">「央视频道」</span> 和 <span className="font-mono font-bold">「体育专区」</span>；<span className="font-mono font-bold">民视无线台</span> 将同时归入 <span className="font-mono font-bold">「港澳台」</span>
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Option 2: Name Normalization Checkboxes */}
              <div className="bg-slate-50/80 border border-slate-200/80 p-5 rounded-2xl space-y-4">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-purple-600" />
                  <h4 className="text-xs font-bold text-slate-800">2. 频道命名格式规范化处理</h4>
                </div>

                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={renameChannels}
                    onChange={(e) => setRenameChannels(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    允许修改频道名称
                    <span className="block text-[11px] font-medium text-slate-500">默认保留原名，仍可整理分组和补充频道资料。</span>
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                    <input
                      type="checkbox"
                      disabled={!renameChannels}
                      checked={renameChannels && normalizeCctv}
                      onChange={(e) => setNormalizeCctv(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">规范 CCTV 央视频道命名</span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        如将 <span className="font-mono text-indigo-600">CCTV1</span> 规范为 <span className="font-mono font-bold text-slate-900">CCTV-1 综合</span>
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                    <input
                      type="checkbox"
                      disabled={!renameChannels}
                      checked={renameChannels && normalizeSatTv}
                      onChange={(e) => setNormalizeSatTv(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">规范各省卫视及港澳台命名</span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        仅使用内置的明确别名，例如「凤凰资讯」整理为「凤凰卫视资讯台」。
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                    <input
                      type="checkbox"
                      disabled={!renameChannels}
                      checked={renameChannels && stripResolution}
                      onChange={(e) => setStripResolution(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">移除独立的技术后缀</span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        例如 [1080P]、-HEVC，保留 IPTV、4K、8K、超高清和频道编号。
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={extractIspAndProvince}
                      onChange={(e) => setExtractIspAndProvince(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">自动提取省份与运营商至源属性</span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        识别频道名和链接中的省份与运营商，写入源属性。
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Option 3: Scope Filter */}
              <div className="bg-slate-50/80 border border-slate-200/80 p-5 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-bold text-slate-800">3. 整理范围限定</h4>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={onlyLocalChannels}
                    onChange={(e) => setOnlyLocalChannels(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">仅整理地方台频道 (跳过央视/卫视/港澳台)</span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      勾选后，仅对频道名称中包含省市县地名的地方台生效，央视、卫视、港澳台等频道将保持原样不作任何变动
                    </span>
                  </div>
                </label>
              </div>

              {/* Bottom Submit Action */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleFetchPreview}
                  disabled={loadingPreview}
                  className={`w-full py-3 px-5 text-white rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${
                    organizeEngine === "fast"
                      ? "bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-700 hover:to-orange-700 shadow-amber-500/20"
                      : "bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 hover:from-indigo-700 hover:to-purple-800 shadow-indigo-500/20"
                  }`}
                >
                  {loadingPreview ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>
                        {organizeEngine === "fast"
                          ? "正在以毫秒级极速规则引擎分析全库频道..."
                          : "正在调用 AI 与多并发引擎分析全库频道..."}
                      </span>
                    </>
                  ) : (
                    <>
                      {organizeEngine === "fast" ? (
                        <Zap className="w-4 h-4 text-amber-200" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      )}
                      <span>
                        {organizeEngine === "fast"
                          ? "⚡ 开始极速分析并生成变更对比预览"
                          : "🤖 开始 AI 深度混合分析并生成对比预览"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* STEP 2: PREVIEW SCREEN */
            <div className="space-y-5 animate-fade-in">
              {/* Timing & Engine Badge */}
              {previewData?.summary && (
                <div className="flex items-center justify-between flex-wrap gap-2 px-1">
                  <div className="flex items-center gap-2">
                    {previewData.summary.engine === "fast_local" ? (
                      <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                        <Zap className="w-3.5 h-3.5 text-amber-600" />
                        极速本地引擎 · 耗时 {(previewData.summary.elapsedMs || 25)}ms
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-indigo-100 text-indigo-900 border border-indigo-300 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                        <Bot className="w-3.5 h-3.5 text-indigo-600" />
                        AI 混合并发加速 · 耗时 {((previewData.summary.elapsedMs || 800) / 1000).toFixed(2)}s
                      </span>
                    )}
                    <span className="text-xs text-slate-500 font-medium">
                      共扫描 {previewData.summary.totalChannels} 个频道，发现 {previewData.summary.modifiedChannelsCount} 处优化项
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep("config")}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer"
                  >
                    切换配置模式
                  </button>
                </div>
              )}

              {/* Summary Metrics Bar */}
              {previewData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">拟整理频道数</span>
                    <span className="text-lg font-black text-slate-800 font-mono">
                      {previewData.summary.modifiedChannelsCount} <span className="text-xs text-slate-400 font-normal">/ {previewData.summary.totalChannels}</span>
                    </span>
                  </div>

                  <div className="bg-purple-50/60 border border-purple-100 p-3.5 rounded-2xl space-y-1">
                    <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider block">名称规范化</span>
                    <span className="text-lg font-black text-purple-700 font-mono">
                      {previewData.summary.nameChangesCount} <span className="text-xs text-purple-400 font-normal">个</span>
                    </span>
                  </div>

                  <div className="bg-indigo-50/60 border border-indigo-100 p-3.5 rounded-2xl space-y-1">
                    <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider block">分组重新归类</span>
                    <span className="text-lg font-black text-indigo-700 font-mono">
                      {previewData.summary.groupChangesCount} <span className="text-xs text-indigo-400 font-normal">个</span>
                    </span>
                  </div>

                  <div className="bg-emerald-50/60 border border-emerald-100 p-3.5 rounded-2xl space-y-1">
                    <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">自动新建分组</span>
                    <span className="text-lg font-black text-emerald-700 font-mono">
                      {previewData.summary.newGroupsToCreate.length} <span className="text-xs text-emerald-500 font-normal">个</span>
                    </span>
                  </div>
                </div>
              )}

              {/* New Groups Pill Info */}
              {previewData?.summary.newGroupsToCreate.length ? (
                <div className="bg-emerald-50/40 border border-emerald-200/80 p-3.5 rounded-2xl flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-emerald-900 shrink-0 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    即将自动创建以下新分组 ({previewData.summary.newGroupsToCreate.length} 个):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {previewData.summary.newGroupsToCreate.map((gName) => (
                      <span key={gName} className="px-2 py-0.5 bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold rounded-lg">
                        +{gName}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="搜索拟变更频道或分组..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50/50 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                  <button
                    onClick={() => setPreviewFilter("all")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      previewFilter === "all" ? "bg-white text-indigo-700 shadow-2xs font-bold" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    全部 ({previewData?.changes.length})
                  </button>
                  <button
                    onClick={() => setPreviewFilter("name")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      previewFilter === "name" ? "bg-white text-indigo-700 shadow-2xs font-bold" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    名称变动 ({previewData?.summary.nameChangesCount})
                  </button>
                  <button
                    onClick={() => setPreviewFilter("group")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      previewFilter === "group" ? "bg-white text-indigo-700 shadow-2xs font-bold" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    分组变动 ({previewData?.summary.groupChangesCount})
                  </button>
                  <button
                    onClick={() => setPreviewFilter("ai")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                      previewFilter === "ai" ? "bg-white text-purple-700 shadow-2xs font-bold" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Bot className="w-3 h-3" />
                    AI 深度识别
                  </button>
                </div>
              </div>

              {/* Table of Changes */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <div className="max-h-[380px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 sticky top-0 z-10">
                      <tr>
                        <th className="py-2.5 px-3.5 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={
                              filteredChanges.length > 0 &&
                              filteredChanges.every((c) => selectedChannelIds.includes(c.channelId))
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                const newIds = Array.from(
                                  new Set([...selectedChannelIds, ...filteredChanges.map((c) => c.channelId)])
                                );
                                setSelectedChannelIds(newIds);
                              } else {
                                const idsToDeselect = filteredChanges.map((c) => c.channelId);
                                setSelectedChannelIds((prev) => prev.filter((id) => !idsToDeselect.includes(id)));
                              }
                            }}
                            className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                          />
                        </th>
                        <th className="py-2.5 px-3">频道名称变更对比</th>
                        <th className="py-2.5 px-3">分组变动对比</th>
                        <th className="py-2.5 px-3">提取的省份 / 运营商 / AI理由</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium">
                      {filteredChanges.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-400">
                            未搜索到匹配的智能整理项目
                          </td>
                        </tr>
                      ) : (
                        filteredChanges.map((item) => {
                          const isChecked = selectedChannelIds.includes(item.channelId);
                          return (
                            <tr
                              key={item.channelId}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedChannelIds((prev) => prev.filter((id) => id !== item.channelId));
                                } else {
                                  setSelectedChannelIds((prev) => [...prev, item.channelId]);
                                }
                              }}
                              className={`hover:bg-slate-50 transition cursor-pointer ${
                                isChecked ? "bg-indigo-50/30" : ""
                              }`}
                            >
                              <td className="py-3 px-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedChannelIds((prev) => [...prev, item.channelId]);
                                    } else {
                                      setSelectedChannelIds((prev) => prev.filter((id) => id !== item.channelId));
                                    }
                                  }}
                                  className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                                />
                              </td>

                              <td className="py-3 px-3">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-slate-500 font-mono line-through decoration-slate-300">
                                      {item.originalName}
                                    </span>
                                    {item.nameChanged ? (
                                      <>
                                        <ArrowRight className="w-3 h-3 text-purple-500 shrink-0" />
                                        <span className="font-bold text-slate-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200/80">
                                          {item.newName}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-[10px] text-slate-400 font-normal ml-1">(保持原名)</span>
                                    )}
                                  </div>
                                  {item.suggestedLogo && (
                                    <div className="flex items-center gap-1.5 text-[10px] text-indigo-700 bg-indigo-50/80 px-2 py-0.5 rounded-lg border border-indigo-100/90 w-fit mt-0.5">
                                      <img
                                        src={item.suggestedLogo}
                                        alt="台标"
                                        className="w-4 h-4 object-contain shrink-0"
                                        onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                                      />
                                      <span className="font-medium">已匹配高清透明台标</span>
                                    </div>
                                  )}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-slate-500 text-[11px]">
                                    {item.originalGroupNames.join(", ")}
                                  </span>
                                  {item.groupsChanged ? (
                                    <>
                                      <ArrowRight className="w-3 h-3 text-indigo-500 shrink-0" />
                                      <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/80">
                                        {item.targetGroupNames.join(", ")}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-[10px] text-slate-400 font-normal ml-1">(分组不变)</span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {item.aiEnhanced && (
                                      <span className="px-1.5 py-0.5 rounded bg-purple-100 border border-purple-200 text-purple-800 text-[9px] font-bold flex items-center gap-1">
                                        <Bot className="w-2.5 h-2.5" />
                                        AI 推导
                                      </span>
                                    )}
                                    {item.detectedProvince && item.detectedProvince !== "全国" ? (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                        省: {item.detectedProvince}
                                      </span>
                                    ) : null}
                                    {item.detectedIsp && item.detectedIsp !== "BGP" ? (
                                      <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold">
                                        网: {item.detectedIsp}
                                      </span>
                                    ) : null}
                                  </div>
                                  {item.aiReason && (
                                    <span className="text-[10px] text-slate-500 leading-tight">
                                      {item.aiReason}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action Buttons in Preview */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setStep("config")}
                    className="py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition flex items-center gap-1"
                  >
                    ← 返回重新配置
                  </button>
                  <span className="text-xs text-slate-500 font-semibold">
                    已勾选 <span className="text-indigo-600 font-bold font-mono">{selectedChannelIds.length}</span> 个频道
                  </span>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-bold text-xs cursor-pointer transition"
                  >
                    放弃取消
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyChanges}
                    disabled={applying || selectedChannelIds.length === 0}
                    className="py-2.5 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    {applying ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>正在应用整理变更...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>确认应用选中的 {selectedChannelIds.length} 项整理</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
