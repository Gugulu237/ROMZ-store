"""Fix App.tsx by removing unused functions"""

# Read the file
with open('src/App.tsx', 'r') as f:
    lines = f.readlines()

# Find and remove unused functions
output = []
skip_until_next_function = False
i = 0

while i < len(lines):
    line = lines[i]
    
    # Skip _RewardsPanel and _Desserts functions
    if 'function _RewardsPanel()' in line or 'function _Desserts()' in line:
        skip_until_next_function = True
        # Skip until we find the next function or main code block
        while i < len(lines):
            i += 1
            if i < len(lines) and (lines[i].strip().startswith('function ') and '{' in lines[i])\
               or (i < len(lines) and lines[i].strip() == '}' and i+1 < len(lines) and \
                   (lines[i+1].strip().startswith('function ') or lines[i+1].strip().startswith('export'))):
                break
        continue
    
    # Skip unused helper functions
    if 'function RuleRow(' in line or 'function DessertsMenu()' in line:
        skip_until_next_function = True
        # Skip this entire function
        brace_count = 0
        while i < len(lines):
            if '{' in lines[i]:
                brace_count += lines[i].count('{')
            if '}' in lines[i]:
                brace_count -= lines[i].count('}')
            i += 1
            if brace_count == 0 and i < len(lines):
                break
        continue
    
    output.append(line)
    i += 1

# Write back
with open('src/App.tsx', 'w') as f:
    f.writelines(output)

print("File fixed!")
