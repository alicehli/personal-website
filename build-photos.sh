#!/bin/bash
# Prepares each trip folder under images/: shrinks new photos to 1600px on their
# longest side, writes a 900px copy to thumbs/, and generates photos.json.
# A photo that already has a thumbnail is skipped; delete a photo's thumbnail to
# process it again.
#
# Usage: ./build-photos.sh

set -e
shopt -s nocaseglob nocasematch nullglob

tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT
tmp="$tmpdir/photo.jpg"

longest_side() {
    sips -g pixelWidth -g pixelHeight "$1" | awk '/^ *pixel(Width|Height):/ { if ($2 > max) max = $2 } END { print max }'
}

for dir in images/20*_*/; do
    mkdir -p "${dir}thumbs"
    for img in "$dir"*.{jpg,jpeg,png}; do
        thumb="${dir}thumbs/$(basename "$img")"
        [ -f "$thumb" ] && continue

        size=$(longest_side "$img")
        # Named explicitly because some .jpg files are really PNGs, which sips
        # would otherwise keep as PNG
        format=jpeg
        [[ "$img" != *.png ]] || format=png
        if [ "$format" = png ]; then
            [ "$size" -le 1600 ] || sips --resampleHeightWidthMax 1600 "$img" >/dev/null
        else
            args=(-s format jpeg -s formatOptions 80)
            [ "$size" -le 1600 ] || args+=(--resampleHeightWidthMax 1600)
            sips "${args[@]}" "$img" --out "$tmp" >/dev/null
            if [ "$size" -gt 1600 ] || [ "$(stat -f %z "$tmp")" -lt "$(stat -f %z "$img")" ]; then
                cp "$tmp" "$img"
            fi
        fi

        # Written last, so an interrupted photo is picked up again
        if [ "$size" -gt 900 ]; then
            sips -s format "$format" -s formatOptions 75 --resampleHeightWidthMax 900 "$img" --out "$thumb" >/dev/null
        else
            cp "$img" "$thumb"
        fi
        echo "Processed: $img"
    done

    # Build photos.json — collect all images and sort alphabetically
    files=()
    for img in "$dir"*.{jpg,jpeg,png}; do
        files+=("$(basename "$img")")
    done

    # Sort the array
    sorted=()
    while IFS= read -r name; do
        [ -n "$name" ] && sorted+=("$name")
    done < <(printf '%s\n' "${files[@]}" | sort -f)

    # Write JSON array
    json="["
    for i in "${!sorted[@]}"; do
        [ "$i" -gt 0 ] && json+=", "
        name=${sorted[$i]//\\/\\\\}
        name=${name//\"/\\\"}
        json+="\"$name\""
    done
    json+="]"

    echo "$json" > "${dir}photos.json"
    echo "Generated: ${dir}photos.json (${#files[@]} photos)"
done
