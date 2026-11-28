// export function enhanceUrl(input: string): string {
// 	if (
// 		input.startsWith("https://")
// 		|| input.startsWith("http://")
// 		|| input.startsWith("ftp://")
// 		|| input.startsWith("localhost:")
// 		|| isComponentUrl(input)
// 	) {
// 		return input;
// 	}
// 	return `https://${input}`;
// }

// export function enhanceUrl(input: string): string {
// 	// 空输入直接返回空字符串
// 	if (input === "") {
// 		return "";
// 	}
//
// 	// 已包含完整协议、localhost 或组件 URL，原样返回
// 	if (
// 		input.startsWith("https://") ||
// 		input.startsWith("http://") ||
// 		input.startsWith("ftp://") ||
// 		input.startsWith("localhost:") ||
// 		input.startsWith("component:") ||
// 		/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(input) // 任意 xxx:// 自定义协议
// 	) {
// 		return input;
// 	}
//
// 	//如果用户部分正确，允许用户手动逐步完成
// 	const targets = [
// 		"https://",
// 		"http://",
// 		"ftp://",
// 		"localhost:",
// 		"component:"
// 	];
// 	for (const target of targets) {
// 		if (target.startsWith(input)) {
// 			return input;
// 		}
// 	}
//
// 	// 默认补全 https://
// 	return `https://${input}`;
// }

const SCHEME_CANDIDATES = [
	"https://",
	"http://",
	"ftp://",
	"localhost:",
	"component:",
] as const;

/** RFC 3986: scheme = ALPHA *( ALPHA / DIGIT / "+" / "-" / "." ) ":" */
const SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/** "host:port" 形态：应补全，而不是当成 "scheme:path" */
function looksLikeHostPort(input: string): boolean {
	if (input.startsWith("[")) return true; // [::1]:8080

	const head = input.match(/^([^:/?#]+):/)?.[1]?.toLowerCase();
	if (!head) return false;
	if (head === "localhost") return true;
	if (/^\d{1,3}(\.\d{1,3}){3}$/.test(head)) return true; // IPv4
	if (head.includes(".")) return true; // example.com:8080
	return false;
}

function pickProtocol(input: string): string {
	const lower = input.toLowerCase();
	if (/^localhost(:|$|\/)/.test(lower)) return "http://";
	if (/^(127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])(:|$|\/)/.test(lower)) return "http://";
	return "https://";
}

export function enhanceUrl(input: string): string {
	const s = input.trim();
	if (s === "") return "";

	const lower = s.toLowerCase();

	// 1. 渐进输入原样保留
	for (const cand of SCHEME_CANDIDATES) {
		if (cand.startsWith(lower)) return input;
	}

	// 2. 任意 "xxx://" 原样
	if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) return input;

	// 3. 任意 "scheme:" 且不是 host:port → 特殊协议，原样
	if (SCHEME_PREFIX.test(s) && !looksLikeHostPort(s)) return input;

	// 4. 补全
	return pickProtocol(s) + s;
}

// export function extractMainDomain(input: string): string {
// 	const url = new URL(enhanceUrl(input));
// 	const hostname = url.hostname;
// 	// 去掉 www. 前缀
// 	const withoutWww = hostname.replace(/^www\./, "");
// 	// 分割域名，取倒数第二个部分（主域名）
// 	const parts = withoutWww.split(".");
// 	if (parts.length >= 2) {
// 		return parts[parts.length - 2];
// 	}
// 	return withoutWww;
// }

/** 提取主域名，主要用于自动标签 */
export function extractMainDomain(input: string): string {
	let url: URL;
	try {
		url = new URL(enhanceUrl(input));
	} catch {
		return "";
	}

	const hostname = url.hostname.replace(/^www\./i, "");
	if (!hostname) return ""; // mailto: / component: 等没有 host

	// 本地与 IP 不拆分
	if (hostname === "localhost") return hostname;
	if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return hostname; // IPv4
	if (hostname.startsWith("[")) return hostname; // IPv6

	const parts = hostname.split(".");
	if (parts.length >= 2) return parts[parts.length - 2];
	return hostname;
}