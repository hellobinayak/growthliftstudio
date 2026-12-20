import re

with open('src/data/blogPosts.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the start of the array
for i, line in enumerate(lines):
    if 'export const blogPosts: BlogPost[] = [' in line:
        array_start_idx = i
        break

# The file ends with:
#   },
# ];

# We need to find the start of the last post.
last_post_start = -1
for i in range(len(lines) - 1, -1, -1):
    if 'slug: "angi-leads-vs-facebook-ads-contractors"' in lines[i]:
        # go up to find the opening brace
        for j in range(i, -1, -1):
            if lines[j].strip() == '{':
                last_post_start = j
                break
        break

if last_post_start == -1:
    print('Failed to find post')
    exit(1)

# The post ends at len(lines) - 2 (since last line is ];)
post_lines = lines[last_post_start : len(lines) - 1]

# Remove it from the end
lines = lines[:last_post_start] + lines[len(lines) - 1:]

# Make sure it ends with a comma
if not post_lines[-1].strip().endswith(','):
    post_lines[-1] = post_lines[-1].rstrip() + ',\n'

# Insert it at array_start_idx + 1
lines = lines[:array_start_idx + 1] + post_lines + lines[array_start_idx + 1:]

with open('src/data/blogPosts.ts', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print('Done correctly!')
