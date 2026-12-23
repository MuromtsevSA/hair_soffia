<?php
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
  http_response_code(405);
  echo "{\"ok\":false}";
  exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
$map = array("instagram" => "Инстаграм", "telegram" => "Телеграм");
$target = is_array($data) && isset($data["target"]) ? $data["target"] : "";

if (!isset($map[$target])) {
  http_response_code(400);
  echo "{\"ok\":false}";
  exit;
}

$where = $map[$target];
$dir = __DIR__ . DIRECTORY_SEPARATOR . "private";
if (!is_dir($dir)) {
  mkdir($dir, 0700, true);
}
$file = $dir . DIRECTORY_SEPARATOR . "clicks.txt";

$fp = fopen($file, "c+");
if (!$fp) {
  http_response_code(500);
  echo "{\"ok\":false}";
  exit;
}
flock($fp, LOCK_EX);
$rawFile = stream_get_contents($fp);
$events = array();
if ($rawFile) {
  foreach (preg_split("/\r\n|\n|\r/", $rawFile) as $line) {
    if (preg_match("/^(\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}:\d{2}) \| (Инстаграм|Телеграм)$/u", $line, $m)) {
      $events[] = $m[1] . " | " . $m[2];
    }
  }
}
$events[] = date("d.m.Y H:i:s") . " | " . $where;
$ig = 0;
$tg = 0;
foreach ($events as $line) {
  if (strpos($line, "Инстаграм") !== false) $ig++;
  if (strpos($line, "Телеграм") !== false) $tg++;
}
$journal = implode("\r\n", array_reverse($events));
$body = "\xEF\xBB\xBFСчётчик переходов — сайт Софии\r\n"
  . "Каждая строка журнала — нажатие кнопки и переход в соцсеть.\r\n"
  . "Обновлено: " . date("d.m.Y H:i:s") . "\r\n\r\n"
  . "Инстаграм: {$ig}\r\n"
  . "Телеграм: {$tg}\r\n"
  . "Всего: " . ($ig + $tg) . "\r\n\r\n"
  . "Журнал\r\n"
  . "------\r\n"
  . $journal . "\r\n";
ftruncate($fp, 0);
rewind($fp);
fwrite($fp, $body);
fflush($fp);
flock($fp, LOCK_UN);
fclose($fp);
echo "{\"ok\":true}";
