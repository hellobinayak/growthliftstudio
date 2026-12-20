import re

with open('src/data/blogPosts.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the start of the array
array_start = content.find('export const blogPosts: BlogPost[] = [')
if array_start == -1:
    print('Array not found')
    exit(1)

array_start = content.find('[', array_start) + 1

# Extract the last post
start_idx = content.rfind('  {', 0, content.rfind('slug: "angi-leads-vs-facebook-ads-contractors"'))
end_idx = content.rfind('  },', start_idx) + 4

post_content = content[start_idx:end_idx]

# Remove the post from the end
new_content = content[:start_idx] + content[end_idx:]

# Ensure there's a comma after the post
if not post_content.strip().endswith(','):
    post_content += ','

# Insert at the beginning of the array
new_content = new_content[:array_start] + '\n' + post_content + '\n' + new_content[array_start:]

# Clean up empty lines
new_content = new_content.replace('\n\n\n', '\n\n')

with open('src/data/blogPosts.ts', 'w', encoding='utf-8') as f:
    f.write(new_content)

print('Post moved successfully')
