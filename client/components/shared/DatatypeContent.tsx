import Box from "@mui/material/Box";
import React from "react";
import styles from "./DatatypeContent.module.css";

interface DatatypeContentProps {
    data: string;
    mimeType: string;
}

// Indent only element-only content. Preserve inline text and xml:space subtrees.
function formatXml(data: string): string {
    if (/<!DOCTYPE/i.test(data)) return data;
    const doc = new DOMParser().parseFromString(data, "application/xml");
    if (doc.querySelector("parsererror")) return data;

    function indent(element: Element, depth: number) {
        if (depth >= 64 || element.getAttribute("xml:space") === "preserve") return;
        const children = Array.from(element.childNodes);
        if (!children.length || children.some((child) => child.nodeType !== Node.ELEMENT_NODE)) return;
        const padding = "  ".repeat(depth);
        for (const child of children) {
            element.insertBefore(doc.createTextNode("\n" + padding + "  "), child);
            indent(child as Element, depth + 1);
        }
        element.appendChild(doc.createTextNode("\n" + padding));
    }

    indent(doc.documentElement, 0);
    const declaration = data.match(/^<\?xml\s[^?]*\?>/)?.[0];
    return (declaration ? declaration + "\n" : "") + new XMLSerializer().serializeToString(doc);
}

const DatatypeContent = ({ data, mimeType }: DatatypeContentProps): React.ReactElement => {
    switch (true) {
        case /image\/[-+.\w]+/.test(mimeType):
            return <img className={styles.viewContentImage} src={data} alt="Datastream Image" />;
        case mimeType === "text/xml":
        case mimeType === "application/xml":
            return <Box className={styles.viewContentText} sx={{ whiteSpace: "pre-wrap" }}>{formatXml(data)}</Box>;
        case /text\/[-+.\w]+/.test(mimeType):
            return <Box className={styles.viewContentText}>{data}</Box>;
        case /audio\/[-+.\w]+/.test(mimeType):
            return (
                <Box className={styles.viewContentAudio}>
                    <audio controls autoPlay preload="auto">
                        <source src={data} type={mimeType} />
                    </audio>
                </Box>
            );
        case /application\/pdf/.test(mimeType):
        default:
            return <object className={styles.viewContentObject} data={data} type={mimeType} />;
    }
};

export default DatatypeContent;
