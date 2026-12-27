import re, os
os.chdir("/workspace/repo")
p = "src/app/app/settings/SettingsForm.tsx"
lines = open(p, encoding="utf-8").read().split("\n")

def find_line(token, after=0):
    for i in range(after, len(lines)):
        if token in lines[i]:
            return i
    raise SystemExit("not found: " + token)

def div_block_start(token, after=0):
    lab = find_line(token, after)
    for j in range(lab, max(0, lab - 6), -1):
        if re.match(r"^        <div", lines[j]):
            return j
    raise SystemExit("no block start for " + token)

i_logo = div_block_start("{t.logoSection}")
i_pin = div_block_start("{t.backupPin}", i_logo)
print("logo", i_logo + 1, "pin", i_pin + 1)

# The logo is card design, not messaging: split it out of the Messages group.
lines.insert(i_pin, "        </>)}")          # close programs, above the pin group
lines.insert(i_pin, "        {showSettings && (<>")
lines.insert(i_logo, "        </>)}")          # close messages, above the logo
lines.insert(i_logo, "        {showPrograms && (<>)")

open(p, "w", encoding="utf-8").write("\n".join(lines))
print("logo split out")
