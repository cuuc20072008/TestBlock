#!/bin/bash
ROOT=$PWD
sessionName=template-extension
# env 运行环境：dev、prod。默认值为 prod
env=${1:-dev}
# browser 运行环境：chrome、edge、firefox。默认值为 chrome
browser=${2:-chrome}

echo 'removing old dist'
rm -r $ROOT/dist

tmux has-session -t $sessionName
hasSession=$?
if [ "$hasSession" = "0" ];then
    tmux attach -t $sessionName
    exit 0
fi
echo "Starting dev session for $sessionName"

tmux new-session -d -s $sessionName -n "compile" "echo start;$SHELL"
t=$sessionName:"compile"
tmux split-window -vb -t $t "trap '' 2;yarn dev --runEnv=${env} --browser=${browser};$SHELL"
tmux split-window -h -t $t "trap '' 2;yarn tsc --watch;$SHELL"
tmux select-pane -D -t $t
tmux attach -t $sessionName