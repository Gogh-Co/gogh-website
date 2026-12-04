// Hands the visitor a file. The link is attached while it is clicked and the
// object URL lives a while longer: revoking it at once can cancel the
// download (Safari, slow disks).
export function saveBlob({ blob, filename }: { blob: Blob; filename: string }) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
