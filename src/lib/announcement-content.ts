import { sanitizeAnnouncementHtml } from "./html-sanitizer";

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function markdownToHtml(value: string): string {
    const escaped = escapeHtml(value.trim());
    const lines = escaped.split(/\r?\n/);
    const output: string[] = [];
    let listType: "ul" | "ol" | null = null;

    const closeList = () => {
        if (listType) {
            output.push(`</${listType}>`);
            listType = null;
        }
    };

    for (const line of lines) {
        const heading = line.match(/^###\s+(.+)$/);
        const unordered = line.match(/^[-*]\s+(.+)$/);
        const ordered = line.match(/^\d+\.\s+(.+)$/);

        if (heading) {
            closeList();
            output.push(`<h3>${heading[1]}</h3>`);
        } else if (unordered || ordered) {
            const nextType = unordered ? "ul" : "ol";
            if (listType !== nextType) {
                closeList();
                listType = nextType;
                output.push(`<${listType}>`);
            }
            output.push(`<li>${(unordered?.[1] || ordered?.[1]) ?? ""}</li>`);
        } else if (line.trim()) {
            closeList();
            output.push(`<p>${line}</p>`);
        }
    }
    closeList();

    return output.join("")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/__(.+?)__/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/_([^_]+)_/g, "<em>$1</em>");
}

export { sanitizeAnnouncementHtml };

export function announcementContentToHtml(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return /<\s*[a-z][^>]*>/i.test(trimmed)
        ? sanitizeAnnouncementHtml(trimmed)
        : markdownToHtml(trimmed);
}
