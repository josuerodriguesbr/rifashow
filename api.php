<?php
// api.php - API para gerenciar a rifa digital

// Configurações de cabeçalho para requisições
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Tratamento para requisições OPTIONS (preflight)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Iniciar sessão para controle de autenticação
session_start();

// Arquivo de dados
$dataFile = 'rifa_data.json';

// Função para ler dados do arquivo
function readData() {
    global $dataFile;
    if (!file_exists($dataFile)) {
        // Dados padrão iniciais
        $defaultData = [
            'config' => [
                'prizeName' => 'iPhone 15 Pro Max',
                'prizeImage' => 'https://images.unsplash.com/photo-1601414241100-f9c4d1fc068d?q=80&w=400&h=400&auto=format&fit=crop',
                'pricePerNumber' => 5.00,
                'winningNumber' => null,
                'isFinished' => false,
                'drawDate' => date('d/m/Y'),
                'adminPassword' => password_hash('admin123', PASSWORD_DEFAULT) // Definindo 'admin123' como senha padrão
            ],
            'reservations' => []
        ];
        file_put_contents($dataFile, json_encode($defaultData, JSON_PRETTY_PRINT));
    }
    return json_decode(file_get_contents($dataFile), true);
}

// Função para salvar dados no arquivo
function saveData($data) {
    global $dataFile;
    file_put_contents($dataFile, json_encode($data, JSON_PRETTY_PRINT));
}

// Função para verificar autenticação de administrador
function isAdminAuthenticated($password) {
    $data = readData();
    
    // Verificar senha normalmente
    if (password_verify($password, $data['config']['adminPassword'])) {
        return true;
    }
    
    // Verificar senha padrão 'admin123' apenas se ainda não foi alterada
    if ($password === 'admin123' && password_verify('admin123', $data['config']['adminPassword'])) {
        return true;
    }
    
    return false;
}

// Função para atualizar senha de administrador
function updateAdminPassword($currentPassword, $newPassword) {
    $data = readData();
    
    // Verificar se a senha atual está correta
    if (!isAdminAuthenticated($currentPassword)) {
        return false;
    }
    
    // Atualizar senha
    $data['config']['adminPassword'] = password_hash($newPassword, PASSWORD_DEFAULT);
    saveData($data);
    return true;
}

// Função para atualizar configurações do prêmio
function updatePrizeConfig($prizeName, $pricePerNumber, $prizeImage, $pixKey = '') {
    $data = readData();
    
    // Atualizar configurações do prêmio
    $data['config']['prizeName'] = $prizeName;
    $data['config']['pricePerNumber'] = $pricePerNumber;
    $data['config']['prizeImage'] = $prizeImage;
    $data['config']['pixKey'] = $pixKey;
    
    saveData($data);
    return $data;
}

// Função para fazer upload da imagem do prêmio
function uploadPrizeImage($imageFile) {
    // Verificar se o diretório de uploads existe, senão criar
    $uploadDir = 'uploads/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    // Verificar se é uma imagem válida
    $check = getimagesize($imageFile["tmp_name"]);
    if ($check === false) {
        throw new Exception("O arquivo não é uma imagem válida.");
    }
    
    // Limitar o tamanho do arquivo (5MB máximo)
    if ($imageFile["size"] > 5000000) {
        throw new Exception("Desculpe, seu arquivo é muito grande. Máximo 5MB.");
    }
    
    // Permitir certos formatos de arquivo
    $imageFileType = strtolower(pathinfo($imageFile["name"], PATHINFO_EXTENSION));
    if ($imageFileType != "jpg" && $imageFileType != "png" && $imageFileType != "jpeg" && $imageFileType != "gif") {
        throw new Exception("Desculpe, apenas arquivos JPG, JPEG, PNG & GIF são permitidos.");
    }
    
    // Gerar nome único para o arquivo
    $newFilename = "premio_" . uniqid() . "." . $imageFileType;
    $targetFile = $uploadDir . $newFilename;
    
    // Tentar mover o arquivo
    if (!move_uploaded_file($imageFile["tmp_name"], $targetFile)) {
        throw new Exception("Desculpe, houve um erro ao enviar seu arquivo.");
    }
    
    // Retornar a URL da imagem
    return $targetFile;
}

// Obter a ação solicitada
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'get_data':
            // Retornar dados públicos (sem informações sensíveis)
            $data = readData();
            unset($data['config']['adminPassword']); // Remover senha antes de enviar
            
            echo json_encode($data);
            break;

        case 'reserve':
            // Reservar números
            $input = json_decode(file_get_contents('php://input'), true);
            $reservation = $input['reservation'];
            
            $data = readData();
            
            // Verificar se os números já estão reservados ou pagos
            foreach ($reservation['numbers'] as $number) {
                foreach ($data['reservations'] as $existingReservation) {
                    if (in_array($number, $existingReservation['numbers']) && 
                       ($existingReservation['status'] === 'reserved' || $existingReservation['status'] === 'paid')) {
                        throw new Exception("O número $number já está reservado ou pago.");
                    }
                }
            }
            
            // Adicionar nova reserva
            $data['reservations'][] = $reservation;
            saveData($data);
            
            echo json_encode(['success' => true]);
            break;

        case 'admin_action':
            // Ações administrativas
            $password = $_POST['password'] ?? '';
            $subAction = $_POST['subAction'] ?? '';
            
            // Se não veio via POST, tentar ler do corpo JSON
            if (!$password && !$subAction) {
                $input = json_decode(file_get_contents('php://input'), true);
                $password = $input['password'] ?? '';
                $subAction = $input['subAction'] ?? '';
            }
            
            // Verificar autenticação
            if (!isAdminAuthenticated($password)) {
                http_response_code(401);
                echo json_encode(['error' => 'Senha de administrador incorreta']);
                break;
            }
            
            $data = readData();
            
            switch ($subAction) {
                case 'verify':
                    // Apenas verificar a autenticação - não faz nenhuma ação
                    // A resposta será tratada no frontend
                    break;
                    
                case 'pay':
                    // Marcar reserva como paga
                    $id = $_POST['id'] ?? ($input['id'] ?? null);
                    foreach ($data['reservations'] as &$reservation) {
                        if ($reservation['id'] == $id) {
                            $reservation['status'] = 'paid';
                            break;
                        }
                    }
                    saveData($data);
                    break;
                    
                case 'delete':
                    // Excluir reserva
                    $id = $_POST['id'] ?? ($input['id'] ?? null);
                    $data['reservations'] = array_filter($data['reservations'], function($r) use ($id) {
                        return $r['id'] != $id;
                    });
                    $data['reservations'] = array_values($data['reservations']); // Reindexar
                    saveData($data);
                    break;
                    
                case 'finish':
                    // Finalizar rifa
                    $winningNumber = $_POST['winningNumber'] ?? ($input['winningNumber'] ?? null);
                    $data['config']['winningNumber'] = (int)$winningNumber;
                    $data['config']['isFinished'] = true;
                    $data['config']['drawDate'] = date('d/m/Y H:i:s');
                    saveData($data);
                    break;
                    
                case 'reset':
                    // Resetar sistema
                    $data['reservations'] = [];
                    $data['config']['winningNumber'] = null;
                    $data['config']['isFinished'] = false;
                    saveData($data);
                    break;
                    
                case 'change_password':
                    // Alterar senha de administrador
                    $currentPassword = $_POST['currentPassword'] ?? ($input['currentPassword'] ?? '');
                    $newPassword = $_POST['newPassword'] ?? ($input['newPassword'] ?? '');
                    
                    if (strlen($newPassword) < 6) {
                        throw new Exception("A nova senha deve ter pelo menos 6 caracteres");
                    }
                    
                    if (!updateAdminPassword($currentPassword, $newPassword)) {
                        throw new Exception("Senha atual incorreta");
                    }
                    break;
                    
                case 'update_prize_config':
                    // Atualizar configurações do prêmio
                    $prizeName = $_POST['prizeName'] ?? ($input['prizeName'] ?? '');
                    $pricePerNumber = $_POST['pricePerNumber'] ?? ($input['pricePerNumber'] ?? 0);
                    $prizeImage = $_POST['prizeImage'] ?? ($input['prizeImage'] ?? '');
                    $pixKey = $_POST['pixKey'] ?? ($input['pixKey'] ?? '');
                    
                    $data = updatePrizeConfig($prizeName, floatval($pricePerNumber), $prizeImage, $pixKey);
                    break;
                    
                case 'upload_prize_image':
                    // Upload da imagem do prêmio
                    if (!isset($_FILES['image'])) {
                        throw new Exception("Nenhuma imagem foi enviada.");
                    }
                    
                    $imageUrl = uploadPrizeImage($_FILES['image']);
                    echo json_encode(['imageUrl' => $imageUrl]);
                    exit(); // Saímos aqui pois já respondemos com JSON
                    
                default:
                    throw new Exception("Ação inválida");
            }
            
            // Preparar resposta (sem incluir a senha)
            $response = $data;
            unset($response['config']['adminPassword']);
            echo json_encode($response);
            break;
            
        default:
            throw new Exception("Ação inválida");
    }
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}
?>