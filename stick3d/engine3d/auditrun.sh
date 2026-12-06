cd /tmp/claude-0/-home-user/eb106172-5c44-508a-900d-915be0db3336/scratchpad/env
export NODE_PATH=$(npm root -g)
for i in 0 1 2 3; do a=$((i*473)); b=$((a+472)); [ $b -gt 1889 ] && b=1889; node audit.mjs $a-$b ${1:-3} $((8300+i)) > out/au$i.log 2>&1 & done; wait
