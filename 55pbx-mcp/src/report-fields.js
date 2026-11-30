// Gerado a partir de https://api-55pbx.readme.io (páginas "Dados da ligação" e "Objeto de resposta").
export const REPORT_FIELDS = {
  "report_01": [
    {
      "field": "timeSlaAttendance",
      "type": "Number",
      "description": "Identificador do cliente na central telefônica"
    },
    {
      "field": "totalData",
      "type": "Number",
      "description": "Total de dados retornados no JSON"
    },
    {
      "field": "totalCallProcessedURA",
      "type": "Number",
      "description": "Total de chamadas processadas na URA (receptivo)"
    },
    {
      "field": "totalCallProcessedQueue",
      "type": "Number",
      "description": "Total de chamadas processadas na fila (receptivo)"
    },
    {
      "field": "totalCallProcessedDialing",
      "type": "Number",
      "description": "Total de chamadas discadas"
    },
    {
      "field": "totalCallAttended",
      "type": "Number",
      "description": "Total de chamadas atendidas (receptivo) + Total de chamadas atendidas (ativo)"
    },
    {
      "field": "totalCallAttendedReceptive",
      "type": "Number",
      "description": "Total de chamadas atendidas (receptivo)"
    },
    {
      "field": "totalTurnRefused",
      "type": "Number",
      "description": "Total de recusa (receptivo)"
    },
    {
      "field": "totalRefusedCalls",
      "type": "Number",
      "description": "Total de chamadas recusadas (receptivo)"
    },
    {
      "field": "totalCallAbandonedQueue",
      "type": "Number",
      "description": "Total de chamadas abandonadas na fila (receptivo)"
    },
    {
      "field": "totalCallAbandonedURA",
      "type": "Number",
      "description": "Total de chamadas retidas na URA (receptivo)"
    },
    {
      "field": "totalCallAttendedActive",
      "type": "Number",
      "description": "total de chamadas ativas atendidas"
    },
    {
      "field": "totalTimeMediumWaitingAbandoned",
      "type": "Number",
      "description": "tempo médio de espera das chamadas abandonadas"
    },
    {
      "field": "timeMaxNavegationURA",
      "type": "Number",
      "description": "tempo máx de navegação em ura"
    },
    {
      "field": "u_redirect",
      "type": "String",
      "description": "redirecionamentos realizados em ura"
    },
    {
      "field": "u_redirect_tm",
      "type": "String",
      "description": "tempo médio dos redirecionamentos"
    },
    {
      "field": "u_redirect_tme",
      "type": "String",
      "description": "tempo médio de espera da fila redirecionamento"
    },
    {
      "field": "u_redirect_tma",
      "type": "String",
      "description": "tempo médio de atendimento da fila redirecionamento"
    },
    {
      "field": "w_totalCallIVRDirectDialing",
      "type": "Number",
      "description": "Total de discagens para ramal em URA (receptivo)"
    },
    {
      "field": "w_totalCallIVRDirectDialingAt",
      "type": "Number",
      "description": "Total de ligações atendidas discadas diretas para ramal em URA (receptivo)"
    },
    {
      "field": "w_totalCallIVRDirectDialingNA",
      "type": "Number",
      "description": "Total de ligações não atendidas discadas diretas para ramal em URA (receptivo)"
    },
    {
      "field": "timeMediumDurationCallActive",
      "type": "String",
      "description": "Tempo médio de duração das chamadas (ativo)"
    },
    {
      "field": "timeMediumDurationCall",
      "type": "String",
      "description": "Tempo médio de duração das chamadas (receptivo)"
    },
    {
      "field": "timeMinDurationCall",
      "type": "String",
      "description": "Tempo mínimo de duração das chamadas (receptivo)"
    },
    {
      "field": "timeMaxDurationCall",
      "type": "String",
      "description": "Tempo máximo de duração das chamadas (receptivo)"
    },
    {
      "field": "timeMinDurationCallActive",
      "type": "String",
      "description": "Tempo mínimo de duração das chamadas (ativo)"
    },
    {
      "field": "timeMaxDurationCallActive",
      "type": "String",
      "description": "Tempo máximo de duração das chamadas (ativo)"
    },
    {
      "field": "timeMediumWaitingAttendance",
      "type": "String",
      "description": "Tempo médio de espera (atendidas) (receptivo)"
    },
    {
      "field": "timeMediumWaitingAttendance Active",
      "type": "String",
      "description": "Tempo médio de espera (atendidas) (ativo)"
    },
    {
      "field": "timeMediumWaitingAbandoned",
      "type": "String",
      "description": "Tempo médio de espera (abandonadas) (receptivo)"
    },
    {
      "field": "timeMediumWaitingAbandoned Active",
      "type": "String",
      "description": "Tempo médio de espera (abandonadas) (ativo)"
    },
    {
      "field": "timeMaxWaitingAttendance",
      "type": "String",
      "description": "Tempo máximo de espera para atendimento (receptivo)"
    },
    {
      "field": "timeMaxWaitingAttendanceActi ve",
      "type": "String",
      "description": "Tempo máximo de espera para atendimento (ativo)"
    },
    {
      "field": "timeMediumNavegationURA",
      "type": "String",
      "description": "Tempo máximo de navegação na URA (receptivo)"
    },
    {
      "field": "totalTransfer",
      "type": "Number",
      "description": "Total de transferências"
    },
    {
      "field": "u_s_transferQueue",
      "type": "Number",
      "description": "Transferência para Filas"
    },
    {
      "field": "u_s_transferIVR",
      "type": "Number",
      "description": "Transferência para URAs"
    },
    {
      "field": "u_s_queueOverflow",
      "type": "Number",
      "description": "total de transbordos de fila para fila"
    },
    {
      "field": "monitoring",
      "type": "Number",
      "description": "Monitoria de ligações através do realtime."
    },
    {
      "field": "monitoringInteractive",
      "type": "Number",
      "description": "Monitoria de ligações através do realtime com interação."
    },
    {
      "field": "monitoringConference",
      "type": "Number",
      "description": "Monitoria de conferência"
    },
    {
      "field": "sla_attendance",
      "type": "String",
      "description": "Nível de serviço em 20 segundos (Ligações)"
    },
    {
      "field": "sla_attendance_wa",
      "type": "String",
      "description": "Nível de serviço em 20 segundos (Sem abandonadas) (receptivo)"
    },
    {
      "field": "sla_abandoned",
      "type": "Number",
      "description": "Ligações abandonadas em até x segundos"
    },
    {
      "field": "percentageCallsAttendedActive",
      "type": "String",
      "description": "Porcentagem de Ligações atendidas (Ativo)"
    },
    {
      "field": "percentageCallsAttended",
      "type": "String",
      "description": "Porcentagem de Ligações atendidas (receptivo)"
    },
    {
      "field": "percentageCallsAbandonedActi ve",
      "type": "String",
      "description": "Porcentagem de Ligações Abandonadas (Ativo)"
    },
    {
      "field": "percentageCallsAbandoned",
      "type": "String",
      "description": "Porcentagem de Ligações Abandonadas (receptivo)"
    },
    {
      "field": "sla_attendance_calls",
      "type": "Number",
      "description": "Ligações atendidas dentro do SLA"
    },
    {
      "field": "u_ivr_transfer",
      "type": "Number",
      "description": "Transferência para Uras"
    },
    {
      "field": "u_queue_transfer",
      "type": "Number",
      "description": "Transferência para Filas"
    },
    {
      "field": "v_ivr_selection_<>_<>_name",
      "type": "String",
      "description": "Seleção de URA"
    }
  ],
  "report_02": [
    {
      "field": "call_id",
      "type": "String",
      "description": "ID da ligação"
    },
    {
      "field": "name",
      "type": "String",
      "description": "Nome do usuário cadastrado no Ramal"
    },
    {
      "field": "ws_ticket_id",
      "type": "Number",
      "description": "ID do Ticket"
    },
    {
      "field": "call_disconnection",
      "type": "String",
      "description": "Tipo da Desconexão (Interna – Ramal / Externa - Cliente)"
    },
    {
      "field": "call_time_total_duration",
      "type": "String",
      "description": "Duração total da chamada"
    },
    {
      "field": "call_time_waiting",
      "type": "String",
      "description": "Tempo de espera até o atendimento"
    },
    {
      "field": "call_time_spoken",
      "type": "String",
      "description": "Tempo Falado"
    },
    {
      "field": "call_url_audio",
      "type": "String",
      "description": "URL do áudio da ligação"
    },
    {
      "field": "branch_number_agent",
      "type": "String",
      "description": "Número do Ramal interno"
    },
    {
      "field": "call_number",
      "type": "String",
      "description": "Número de Telefone"
    },
    {
      "field": "call_area_code",
      "type": "String",
      "description": "Código de área(DDD)"
    },
    {
      "field": "wg_country_code",
      "type": "Number",
      "description": "Código de País(DDI)"
    },
    {
      "field": "totalCallAbandonedURA",
      "type": "Number",
      "description": "Total de chamadas retidas na URA (receptivo)"
    },
    {
      "field": "wf_states",
      "type": "String",
      "description": "País"
    },
    {
      "field": "call_date",
      "type": "String",
      "description": "Data da Ligação(DD/MM-AAAA)"
    },
    {
      "field": "queue_name",
      "type": "String",
      "description": "Fila de atendimento da ligação"
    },
    {
      "field": "type_call",
      "type": "String",
      "description": "Tipo da Ligação"
    },
    {
      "field": "call_number_input",
      "type": "String",
      "description": "Número de entrada da ligação"
    },
    {
      "field": "call_document",
      "type": "String",
      "description": "Documento"
    },
    {
      "field": "call_order",
      "type": "String",
      "description": "ID Pedido"
    },
    {
      "field": "way_ura",
      "type": "String",
      "description": "Tempo na URA"
    },
    {
      "field": "call_time_URA",
      "type": "String",
      "description": "Tempo máximo de duração das chamadas (ativo)"
    },
    {
      "field": "wl_time_attended",
      "type": "String",
      "description": "Data e Hora do atendimento(YYYY-MM- DDTHH:MM:SS.000Z)"
    },
    {
      "field": "call_id_origin",
      "type": "String",
      "description": "ID de origem da chamada(Para ligações Transferidas)"
    },
    {
      "field": "wk_ivr_<>_name",
      "type": "String",
      "description": "Nome da URA"
    },
    {
      "field": "wk_ivr_<>_option",
      "type": "String",
      "description": "Opção selecionada na URA"
    },
    {
      "field": "wb_call_hour",
      "type": "String",
      "description": "Horário de entrada da ligação"
    },
    {
      "field": "week_day",
      "type": "String",
      "description": "Dia da Semana da ligação"
    },
    {
      "field": "wt_agents_called",
      "type": "String",
      "description": "Agentes chamados"
    },
    {
      "field": "wu_call_cost",
      "type": "String",
      "description": "Custo da ligação"
    },
    {
      "field": "wl_attended_date",
      "type": "Number",
      "description": "Data do atendimento da Ligação(DD/MM/AAAA)"
    },
    {
      "field": "wl_attended_hour",
      "type": "Number",
      "description": "Horário do atendimento(HH:MM)"
    },
    {
      "field": "wh_question_<num>_<nome>",
      "type": "String",
      "description": "Nome da pesquisa de satisfação"
    },
    {
      "field": "wk_ivr_<num>_option",
      "type": "String",
      "description": "Opção selecionada na pesquisa"
    },
    {
      "field": "wx_queue_overflow",
      "type": "String",
      "description": "registra cada fila que ocorreu transbordo separado por ponto e vírgula"
    },
    {
      "field": "wy_branch_mask_agent",
      "type": "String",
      "description": "máscara do ramal"
    },
    {
      "field": "wx_queue_id",
      "type": "String",
      "description": "id da fila"
    },
    {
      "field": "wg_country_code_klipfolio",
      "type": "String",
      "description": "código de cada estado do Mapa brasileiro utilizado no DataViz Klipfolio"
    },
    {
      "field": "wv_data_form_id",
      "type": "String",
      "description": "id de formulário configurado no admin"
    },
    {
      "field": "wv_data_fone",
      "type": "String",
      "description": "dados de telefone de lista de contato da discadora"
    },
    {
      "field": "wv_data_contact_time",
      "type": "String",
      "description": "dados de lista de contato de discadora"
    },
    {
      "field": "wv_data_callback",
      "type": "String",
      "description": "dados de callback de discadora"
    },
    {
      "field": "wv_data_last_queue",
      "type": "String",
      "description": "dados de fila de discadora"
    }
  ],
  "report_03": [
    {
      "field": "name",
      "type": "String",
      "description": "Nome do usuário cadastrado no Ramal"
    },
    {
      "field": "number",
      "type": "String",
      "description": "Número interno do Ramal"
    },
    {
      "field": "daysLogged",
      "type": "Number",
      "description": "Dias Logados com base na extração"
    },
    {
      "field": "timeTotalLogged",
      "type": "String",
      "description": "Tempo Total Logado"
    },
    {
      "field": "timeMediumLoggedDays",
      "type": "String",
      "description": "Média de tempo logado por dia"
    },
    {
      "field": "timeMediumLogged",
      "type": "String",
      "description": "Média de tempo logado por sessão"
    },
    {
      "field": "quantityRefusal",
      "type": "Number",
      "description": "Quantidade de Recusa"
    },
    {
      "field": "timeMediumPausedDays",
      "type": "String",
      "description": "Média de tempo pausado por dia"
    },
    {
      "field": "quantityBreaks",
      "type": "Number",
      "description": "Quantidade de Pausas"
    },
    {
      "field": "timeMediumPaused",
      "type": "Number",
      "description": "Tempo médio pausado"
    },
    {
      "field": "timeTotalPaused",
      "type": "String",
      "description": "Tempo total pausado"
    },
    {
      "field": "sla_attendance",
      "type": "String",
      "description": "SLA Atendimento"
    },
    {
      "field": "timeMaxDurationCall",
      "type": "String",
      "description": "Tempo máximo de duração em ligação"
    },
    {
      "field": "timeMinDurationCall",
      "type": "String",
      "description": "Tempo minimo de duração em ligação"
    },
    {
      "field": "timeTotalSpoken",
      "type": "String",
      "description": "Tempo Total Falado"
    },
    {
      "field": "timeMediumSpokenDays",
      "type": "String",
      "description": "Tempo Médio Falado"
    },
    {
      "field": "attendedActive",
      "type": "Number",
      "description": "Quantidade de Atendimentos Ativo"
    },
    {
      "field": "attendedReceptive",
      "type": "Number",
      "description": "Quantidade de Atendimentos Receptivo"
    },
    {
      "field": "quantityAttendance",
      "type": "String",
      "description": "Quantidade de ligações atendidas"
    },
    {
      "field": "quantityNotAttendedActive",
      "type": "Number",
      "description": "Quantidade de ligações não atendidas(Ativo)"
    },
    {
      "field": "productivity",
      "type": "String",
      "description": "Produtividade"
    },
    {
      "field": "timeIdle",
      "type": "String",
      "description": "Tempo de ociosidade"
    },
    {
      "field": "timeMediumSpoken",
      "type": "String",
      "description": "Tempo médio falado"
    }
  ],
  "report_04": [
    {
      "field": "name",
      "type": "String",
      "description": "Nome do usuário cadastrado no Ramal"
    },
    {
      "field": "branch",
      "type": "String",
      "description": "Máscara do Ramal"
    },
    {
      "field": "queue_name",
      "type": "String",
      "description": "Nome da Fila"
    },
    {
      "field": "time",
      "type": "String",
      "description": "Horário (AAAA-MM-DDTHH:MM:SS.691Z)"
    },
    {
      "field": "event",
      "type": "String",
      "description": "Ação tomada(Login/Pausa)"
    },
    {
      "field": "date",
      "type": "String",
      "description": "Data da ação(DD/MM/AAAA)"
    },
    {
      "field": "hour_start",
      "type": "String",
      "description": "Hora de Inicio da ação(HH:MM:SS)"
    },
    {
      "field": "date_end",
      "type": "String",
      "description": "Data do fim da ação(DD/MM/AAAA)"
    },
    {
      "field": "hour_end",
      "type": "String",
      "description": "Hora de fim da ação(HH:MM:SS)"
    },
    {
      "field": "duration",
      "type": "String",
      "description": "Duração da ação"
    },
    {
      "field": "pause_reason",
      "type": "String",
      "description": "Razão da Pausa(cód - Nome)"
    },
    {
      "field": "pause_id",
      "type": "String",
      "description": "ID da Pausa(Associado apena a ações de Pausa)"
    },
    {
      "field": "difTime",
      "type": "String",
      "description": "Tempo Restante de Pausa"
    },
    {
      "field": "quantity",
      "type": "String",
      "description": "Quantidade de Pausas(atual/total)"
    }
  ],
  "realtime_webhook": [
    {
      "field": "central_id",
      "type": "String",
      "description": "Identificador do cliente na central telefônica"
    },
    {
      "field": "branch_mask",
      "type": "Number",
      "description": "Ramal do usuário"
    },
    {
      "field": "call_id",
      "type": "String",
      "description": "Identificador da ligação"
    },
    {
      "field": "call_date",
      "type": "Date",
      "description": "Data da ligação"
    },
    {
      "field": "call_terminal",
      "type": "String",
      "description": "Número tronco de envio/recebimento da ligação"
    },
    {
      "field": "call_type",
      "type": "String",
      "description": "Tipo de ligação (ativo/receptivo)"
    },
    {
      "field": "call_number",
      "type": "String",
      "description": "Número de chamada"
    },
    {
      "field": "call_area_code",
      "type": "String",
      "description": "DDD de chamada"
    },
    {
      "field": "call_country_code",
      "type": "String",
      "description": "Código do país de chamada"
    },
    {
      "field": "call_document",
      "type": "String",
      "description": "Documento CPF/CNPJ digitado na URA"
    },
    {
      "field": "call_order",
      "type": "String",
      "description": "Número de pedido digitado na URA"
    },
    {
      "field": "call_ura",
      "type": "String",
      "description": "Opções escolhidas na URA"
    },
    {
      "field": "call_queue",
      "type": "String",
      "description": "Fila de atendimento qual a chamada foi encaminhada"
    },
    {
      "field": "call_status",
      "type": "String",
      "description": "Status da ligação"
    },
    {
      "field": "call_disconnection",
      "type": "String",
      "description": "Origem da desconexão"
    },
    {
      "field": "call_time",
      "type": "Number",
      "description": "Tempo em segundos efetivo da ligação"
    },
    {
      "field": "call_duration",
      "type": "Number",
      "description": "Tempo total de duração da ligação em segundos"
    },
    {
      "field": "call_time_waiting",
      "type": "Number",
      "description": "Tempo de espera para atendimento da ligação em segundos"
    },
    {
      "field": "call_url_audio",
      "type": "String",
      "description": "URL com o áudio da ligação"
    },
    {
      "field": "call_tax",
      "type": "Number",
      "description": "Custo por minuto da ligação"
    },
    {
      "field": "call_tax_type",
      "type": "String",
      "description": "Tipo de custo por ligação"
    },
    {
      "field": "call_cost",
      "type": "Number",
      "description": "Custo total da ligação"
    },
    {
      "field": "call_balance",
      "type": "Number",
      "description": "Saldo atual apos a ligação"
    },
    {
      "field": "call_rating",
      "type": "Number",
      "description": "Nota da Pesquisa de satisfação"
    },
    {
      "field": "call_rating_weight",
      "type": "Number",
      "description": "Peso da Pesquisa de satisfação"
    },
    {
      "field": "call_rating_type",
      "type": "Number",
      "description": "Tipo da Pesquisa de satisfação"
    },
    {
      "field": "call_rating_yes",
      "type": "Number",
      "description": "Nota Sim na Pesquisa de satisfação"
    },
    {
      "field": "call_rating_no",
      "type": "Number",
      "description": "Nota Não na Pesquisa de satisfação"
    },
    {
      "field": "call_rating_form_id",
      "type": "Number",
      "description": "Id do formulário de Pesquisa de satisfação"
    },
    {
      "field": "call_rating_name",
      "type": "String",
      "description": "Nome do Formulário de Pesquisa de Satisfação"
    },
    {
      "field": "call_total_time",
      "type": "Number",
      "description": "Tempo total da ligação"
    }
  ]
};
