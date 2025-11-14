#!/bin/bash
#NOTE require /utils/env to be sourced

export ROOT=$PWD
name=TEMPLATE_EXTENSION
# env 运行环境：dev、prod。默认值为 prod
env=${1:-prod}
# browser 运行环境：chrome、edge、firefox。默认值为 chrome
browser=${2:-chrome}

# 取出 manifest 中的 version 字段
manifestPath=manifest.json
version=$(cat $manifestPath | grep '"version":' | sed 's/.*"\(.*\)".*/\1/')

# 开始打包。高亮，蓝色
echo -e "\033[36m Start pack $name $version for $browser in $env env \033[0m"

# 删除 dist 目录
rm -r $ROOT/dist

# 判断 env 是否为 dev、prod 中的一种，若不是，提示并退出
if [[ $env != "dev" && $env != "prod" ]]; then
  # 高亮提示
  echo -e "\033[31m env must be one of dev, prod \033[0m"
  exit
fi

# 判断 browser 是否为 chrome、edge、firefox 中的一种，若不是，提示并退出
if [[ $browser != "chrome" && $browser != "edge" && $browser != "firefox" ]]; then
  # 高亮提示
  echo -e "\033[31m browser must be one of chrome, edge, firefox \033[0m"
  exit
fi

file_name="${name}_${env}_${browser}_${version}.zip"

# do yarn install before build
yarn install || {
  printf "\nPack failed! when running \"yarn install\". Please check \n"
  exit 1
}
yarn run build --runEnv=${env} --browser=${browser} || {
  printf "\nPack failed! when running \"yarn run build\". Please check \n"
  exit 1
}

cd $ROOT/dist

zip -q -r $file_name * -x "*.zip"

mv *.zip ../

# 打包成功
echo -e "\033[32m Pack Success: $file_name \033[0m"